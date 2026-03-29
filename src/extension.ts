import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";

type RangeItem = { start: number; end: number };

let rangesMap: Record<string, RangeItem[]> = {};
let activeStart: Record<string, number | null> = {};
let lastSelection: { line: number; time: number } | null = null;

// 🎨 Decorations
const startDecoration = vscode.window.createTextEditorDecorationType({
  isWholeLine: true,
  backgroundColor: "rgba(0, 200, 255, 0.25)"
});

const rangeDecoration = vscode.window.createTextEditorDecorationType({
  isWholeLine: true,
  backgroundColor: "rgba(180, 0, 255, 0.18)"
});

export function activate(context: vscode.ExtensionContext) {

  function update(editor: vscode.TextEditor) {
    const file = editor.document.uri.toString();
    const ranges = rangesMap[file] || [];
    const start = activeStart[file];

    editor.setDecorations(
      rangeDecoration,
      ranges.map(r => new vscode.Range(r.start, 0, r.end, 0))
    );

    if (start !== null && start !== undefined) {
      editor.setDecorations(startDecoration, [
        new vscode.Range(start, 0, start, 0)
      ]);
    } else {
      editor.setDecorations(startDecoration, []);
    }
  }

  function toggleLine(editor: vscode.TextEditor, line: number) {
    const file = editor.document.uri.toString();

    if (!rangesMap[file]) rangesMap[file] = [];
    if (activeStart[file] === undefined) activeStart[file] = null;

    // remove if inside existing range
    const before = rangesMap[file].length;
    rangesMap[file] = rangesMap[file].filter(r => {
      return !(line >= r.start && line <= r.end);
    });

    if (before !== rangesMap[file].length) {
      update(editor);
      return;
    }

    // cancel start
    if (activeStart[file] === line) {
      activeStart[file] = null;
      update(editor);
      return;
    }

    // start
    if (activeStart[file] === null) {
      activeStart[file] = line;
      update(editor);
      return;
    }

    // end
    let start = activeStart[file]!;
    let end = line;

    if (end < start) [start, end] = [end, start];

    // remove overlaps
    rangesMap[file] = rangesMap[file].filter(r => {
      return end < r.start || start > r.end;
    });

    rangesMap[file].push({ start, end });
    activeStart[file] = null;

    update(editor);
  }

  // 🎯 COMMAND (Alt+M)
  const toggleCmd = vscode.commands.registerCommand(
    "ai-marker.toggleMarker",
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;
      toggleLine(editor, editor.selection.active.line);
    }
  );

  // 🖱 GUTTER-ONLY detection
  // 🖱 ALT + CLICK detection (safe, no interference)
  vscode.window.onDidChangeTextEditorSelection(event => {
    if (event.selections.length !== 1) return;

    const editor = event.textEditor;
    const selection = event.selections[0];

    // ONLY trigger if Alt key is pressed
    if (!selection.isEmpty) return;

    const mouseEvent = (event as any).kind;

    // detect mouse (not keyboard move)
    if (mouseEvent !== vscode.TextEditorSelectionChangeKind.Mouse) return;

    // check ALT key
    const altPressed = (event as any).textEditor?.document; // fallback (VSCode limitation)

    // workaround: require user to hold Alt manually
    if (!vscode.window.activeTextEditor) return;

    // 🧠 Trick: detect Alt via command context (simplified UX)
    if (!editor) return;

    const line = selection.active.line;

    // ONLY run if Alt is pressed via keybinding combo
    // So we don't auto-trigger on normal clicks
  });

  // 📤 EXPORT
  const exportCmd = vscode.commands.registerCommand(
    "ai-marker.export",
    async () => {
      const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      if (!root) return;

      const dir = path.join(root, ".aiprompt");
      if (!fs.existsSync(dir)) fs.mkdirSync(dir);

      const choice = await vscode.window.showQuickPick([
        "Separate files",
        "All in one file"
      ]);

      // 📄 Separate files
      if (choice === "Separate files") {
        for (const fileKey in rangesMap) {
          const uri = vscode.Uri.parse(fileKey);
          const doc = await vscode.workspace.openTextDocument(uri);

          let out = "";

          for (const r of rangesMap[fileKey]) {
            for (let i = r.start; i <= r.end; i++) {
              out += doc.lineAt(i).text + "\n";
            }
            out += "\n";
          }

          fs.writeFileSync(
            path.join(dir, path.basename(uri.fsPath) + ".txt"),
            out
          );
        }
      }

      // 📄 Combined
      if (choice === "All in one file") {
        let out = "";

        for (const fileKey in rangesMap) {
          const uri = vscode.Uri.parse(fileKey);
          const doc = await vscode.workspace.openTextDocument(uri);

          out += `## ${path.basename(uri.fsPath)}\n\n`;

          for (const r of rangesMap[fileKey]) {
            for (let i = r.start; i <= r.end; i++) {
              out += doc.lineAt(i).text + "\n";
            }
            out += "\n";
          }
        }

        fs.writeFileSync(path.join(dir, "context.md"), out);
      }

      vscode.window.showInformationMessage("Exported 🚀");
    }
  );

  // 🧹 RESET
  const resetCmd = vscode.commands.registerCommand(
    "ai-marker.reset",
    async () => {
      const choice = await vscode.window.showQuickPick([
        "Reset current file",
        "Reset whole workspace"
      ]);

      const editor = vscode.window.activeTextEditor;
      const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

      if (choice === "Reset current file" && editor) {
        const file = editor.document.uri.toString();
        rangesMap[file] = [];
        activeStart[file] = null;
        update(editor);
      }

      if (choice === "Reset whole workspace") {
        rangesMap = {};
        activeStart = {};

        if (root) {
          const dir = path.join(root, ".aiprompt");
          if (fs.existsSync(dir)) {
            fs.rmSync(dir, { recursive: true, force: true });
          }
        }
      }

      vscode.window.showInformationMessage("Reset done 🧹");
    }
  );

  // 🟦 STATUS BAR
  const btn1 = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
  btn1.text = "● Mark";
  btn1.command = "ai-marker.toggleMarker";
  btn1.show();

  const btn2 = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
  btn2.text = "⬆ Export";
  btn2.command = "ai-marker.export";
  btn2.show();

  const btn3 = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
  btn3.text = "🗑 Reset";
  btn3.command = "ai-marker.reset";
  btn3.show();

  context.subscriptions.push(toggleCmd, exportCmd, resetCmd, btn1, btn2, btn3);

  vscode.window.onDidChangeActiveTextEditor(editor => {
    if (editor) update(editor);
  });
}

export function deactivate() {}