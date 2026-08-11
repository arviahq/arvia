import fs from "node:fs";
import path from "node:path";
import {
  arbitraryDtsPathFor,
  compileWithImports,
  finalizeDtsContent,
} from "@arviahq/compiler";
import { scheduleDtsWrite } from "@arviahq/compiler/dts-writer";
import type { TextDocument } from "vscode-languageserver-textdocument";
import { fileForUri } from "./documents.js";
import type { WorkspaceState } from "./workspace.js";

/**
 * After a clean compile, debounce-write the sibling `*.d.arv.ts`.
 * On errors, leave the last good file alone — never write garbage mid-edit.
 */
export function scheduleSiblingDtsEmit(
  doc: TextDocument,
  workspace: WorkspaceState,
  enabled: boolean,
): void {
  if (!enabled) return;
  const file = fileForUri(doc.uri);
  if (!file.endsWith(".arv")) return;

  const sharedEnvFile = workspace.themePathFor(file) === path.resolve(file);
  const result = compileWithImports(doc.getText(), {
    filename: file,
    sharedEnvFile,
    readFile: (absolutePath) => {
      try {
        return fs.readFileSync(absolutePath, "utf8");
      } catch {
        return null;
      }
    },
  });

  if (result.diagnostics.some((d) => d.severity === "error") || result.dts === null) {
    return;
  }

  scheduleDtsWrite(arbitraryDtsPathFor(file), finalizeDtsContent(file, result.dts));
}
