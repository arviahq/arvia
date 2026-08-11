# Arvia for VS Code

Syntax highlighting, bracket behavior and a file icon for `.arv` design system files.

## Install

Install from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=arviahq.arvia), or from the command line:

```bash
code --install-extension arviahq.arvia
```

## Develop

Open this repository in VS Code and press <kbd>F5</kbd> (the "Run Arvia VS Code Extension"
launch configuration starts an Extension Development Host rooted at `examples/demo`).
Open any `.arv` file to see the grammar in action.

## Features

- Highlighting for `theme`, `global`, `style`, `component`, slots, variants,
  `when`, and `composes`
- Token references (`color.primary`), hex colors, numbers/units and strings
- `&:state` selector highlighting
- Line (`//`) and block (`/* */`) comment toggling, auto-closing pairs, folding
- Language server diagnostics, completion, hover, and go-to-definition
- Sibling `*.d.arv.ts` emit on clean compile (`arvia.emitDeclarations`, default on)
- Explorer file nesting: `button.arv` nests `button.d.arv.ts` (via
  `explorer.fileNesting` defaults)

## Settings

| Setting                  | Default | Meaning                                                        |
| ------------------------ | ------- | -------------------------------------------------------------- |
| `arvia.emitDeclarations` | `true`  | Write sibling `*.d.arv.ts` when a `.arv` file compiles cleanly |
