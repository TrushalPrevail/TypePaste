const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const vscode = require('vscode');

const paste = 'typepaste.paste';

async function waitFor(predicate, description) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (predicate()) return;
    await delay(25);
  }
  assert.fail(description);
}

async function run() {
  const previousClipboard = await vscode.env.clipboard.readText();
  let testClipboard;

  async function copy(text) {
    await vscode.env.clipboard.writeText(text);
    testClipboard = text;
  }

  try {
    const document = await vscode.workspace.openTextDocument({
      language: 'python',
      content: 'a = old\nb = old\n'
    });
    const editor = await vscode.window.showTextDocument(document);
    editor.selections = [new vscode.Selection(1, 4, 1, 7), new vscode.Selection(0, 4, 0, 7)];
    await copy('"👩‍💻"');
    await vscode.commands.executeCommand(paste);
    assert.equal(document.getText(), 'a = "👩‍💻"\nb = "👩‍💻"\n');
    assert.equal(editor.selection.active.line, 1);
    await vscode.commands.executeCommand('undo');
    assert.equal(document.getText(), 'a = old\nb = old\n');

    editor.selection = new vscode.Selection(2, 0, 2, 0);
    await editor.edit(edit => edit.setEndOfLine(vscode.EndOfLine.CRLF));
    await copy('A\n\tB');
    await vscode.commands.executeCommand(paste);
    assert.equal(document.getText(), 'a = old\r\nb = old\r\nA\r\n\tB');

    const before = document.getText();
    await copy('x'.repeat(100));
    const running = vscode.commands.executeCommand(paste);
    await waitFor(() => document.getText().length > before.length, 'Animation did not start');
    await vscode.commands.executeCommand('typepaste.cancel');
    await running;
    assert.ok(document.getText().length < before.length + 100);
    await vscode.commands.executeCommand('undo');
    assert.equal(document.getText(), before);

    await copy('z'.repeat(1201));
    const initialVersion = document.version;
    await vscode.commands.executeCommand(paste);
    assert.equal(document.version, initialVersion + 1);
    assert.equal(document.getText().length, before.length + 1201);

    const notebook = await vscode.workspace.openNotebookDocument('jupyter-notebook',
      new vscode.NotebookData([
        new vscode.NotebookCellData(vscode.NotebookCellKind.Code, '', 'python'),
        new vscode.NotebookCellData(vscode.NotebookCellKind.Markup, '', 'markdown')
      ]));
    const notebookEditor = await vscode.window.showNotebookDocument(notebook);
    for (const [index, content] of ['x = 1', '# Notes'].entries()) {
      const cell = notebook.cellAt(index);
      notebookEditor.selection = new vscode.NotebookRange(index, index + 1);
      await vscode.commands.executeCommand('notebook.cell.edit');
      await waitFor(() => vscode.window.activeTextEditor?.document === cell.document,
        `Notebook cell ${index} did not become the active text editor`);
      await copy(content);
      await vscode.commands.executeCommand(paste);
      assert.equal(cell.document.getText(), content);
      await vscode.commands.executeCommand('undo');
      assert.equal(cell.document.getText(), '');
    }
  } finally {
    if (await vscode.env.clipboard.readText() === testClipboard) {
      await vscode.env.clipboard.writeText(previousClipboard);
    }
  }
}

module.exports = { run };
