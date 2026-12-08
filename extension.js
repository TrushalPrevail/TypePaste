const vscode = require('vscode');
const { setTimeout: delay } = require('node:timers/promises');

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const nativePaste = 'editor.action.clipboardPasteAction';
const keyboardRows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function activate(context) {
  let activeRun;
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
  status.text = '$(keyboard) TypePaste';
  status.tooltip = 'Stop typing';
  status.command = 'typepaste.cancel';
  status.accessibilityInformation = { label: 'TypePaste is typing. Click to stop.' };

  function stop() {
    activeRun?.controller.abort();
  }

  context.subscriptions.push(
    status,
    new vscode.Disposable(stop),
    vscode.commands.registerCommand('typepaste.cancel', stop),
    vscode.commands.registerCommand('typepaste.openSettings', () =>
      vscode.commands.executeCommand('workbench.action.openSettings', '@ext:typepaste-local.typepaste')
    ),
    vscode.commands.registerCommand('typepaste.pasteNormally', async () => {
      const running = activeRun;
      stop();
      if (running) await running.done;
      await vscode.commands.executeCommand(nativePaste);
    }),
    vscode.window.onDidChangeActiveTextEditor(editor => {
      if (activeRun && editor !== activeRun.editor) stop();
    }),
    vscode.window.onDidChangeTextEditorSelection(event => {
      if (event.textEditor === activeRun?.editor &&
          (event.kind === vscode.TextEditorSelectionChangeKind.Keyboard ||
           event.kind === vscode.TextEditorSelectionChangeKind.Mouse)) {
        stop();
      }
    }),
    vscode.commands.registerCommand('typepaste.paste', async () => {
      if (activeRun) return;
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('TypePaste needs an editable text editor or a notebook cell in edit mode.');
        return;
      }

      const run = { editor, controller: new AbortController() };
      activeRun = run;
      run.done = runPaste(run);
      await run.done;
    })
  );

  async function runPaste({ editor, controller }) {
    const { signal } = controller;
    try {
      const { document } = editor;
      const version = document.version;
      const selections = editor.selections;
      const clipboard = await vscode.env.clipboard.readText();
      if (signal.aborted || document.version !== version ||
          !sameSelections(selections, editor.selections)) return;

      if (!clipboard) {
        await vscode.commands.executeCommand(nativePaste);
        return;
      }

      const config = vscode.workspace.getConfiguration('typepaste', document);
      const speed = config.get('charactersPerSecond', 20);
      const variation = config.get('timingVariation', 0.45);
      const typoRate = config.get('typoRate', 3);
      const hesitationRate = config.get('hesitationRate', 12);
      const threshold = config.get('instantPasteThreshold', 1200);
      const eol = document.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
      const value = clipboard.replace(/\r\n|\r|\n/g, eol);
      const instant = threshold > 0 && value.length > threshold && exceedsThreshold(value, threshold);
      if (!instant) {
        status.show();
        await vscode.commands.executeCommand('setContext', 'typepaste.running', true);
      }
      if (document.version !== version || !sameSelections(selections, editor.selections)) return;

      await insertText(editor, selections, value, { instant, speed, variation, typoRate, hesitationRate, signal });
    } catch (error) {
      if (error.name !== 'AbortError') {
        vscode.window.showWarningMessage(`TypePaste stopped. ${error.message}`);
      }
    } finally {
      status.hide();
      try {
        await vscode.commands.executeCommand('setContext', 'typepaste.running', false);
      } finally {
        activeRun = undefined;
      }
    }
  }
}

function sameSelections(before, after) {
  return before.length === after.length &&
    before.every((selection, index) => selection.isEqual(after[index]));
}

function exceedsThreshold(value, threshold) {
  let count = 0;
  for (const _ of graphemes.segment(value)) {
    if (++count > threshold) return true;
  }
  return false;
}

async function insertText(editor, selections, value, options) {
  const { instant, speed, variation, typoRate, hesitationRate, signal } = options;
  const { document } = editor;
  const targets = selections.map((range, index) => ({ range, index }))
    .sort((a, b) => a.range.start.compareTo(b.range.start) || a.range.end.compareTo(b.range.end));
  const parts = instant ? [{ segment: value }] : graphemes.segment(value);
  let consumed = 0;
  let version = document.version;
  let undoOpen = false;
  let pendingTypo;

  async function editTargets(text, last) {
    if (document.isClosed || document.version !== version) return false;
    // Earlier replacements shift the offsets of the later cursors.
    let shift = 0;
    const offsets = targets.map(({ range }) => {
      const start = document.offsetAt(range.start);
      const end = document.offsetAt(range.end);
      const cursor = start + shift + text.length;
      shift += text.length - (end - start);
      return cursor;
    });
    const applied = await editor.edit(edit => {
      for (const { range } of targets) edit.replace(range, text);
    }, { undoStopBefore: !undoOpen, undoStopAfter: last });
    if (!applied) return false;

    undoOpen = !last;
    if (document.version > version + 1) return false;
    version = document.version;
    if (document.isClosed) return false;

    const cursors = [];
    targets.forEach((target, index) => {
      const position = document.positionAt(offsets[index]);
      target.range = cursors[target.index] = new vscode.Selection(position, position);
    });
    if (!signal.aborted) {
      editor.selections = cursors;
      editor.revealRange(cursors[0]);
    }
    return true;
  }

  try {
    for (const { segment } of parts) {
      if (signal.aborted || document.isClosed || document.version !== version) break;

      const typo = !instant && consumed > 0 && Math.random() * 100 < typoRate
        ? nearbyLetter(segment) : undefined;
      if (typo) {
        if (!await editTargets(typo, false)) break;
        pendingTypo = targets.map(({ range }) => new vscode.Range(
          range.start.translate(0, -typo.length), range.start
        ));
        await delay(randomBetween(180, 420), undefined, { signal });
        if (signal.aborted) break;
        targets.forEach((target, index) => { target.range = pendingTypo[index]; });
        if (!await editTargets('', false)) break;
        pendingTypo = undefined;
        if (signal.aborted) break;
        await delay(randomBetween(45, 120), undefined, { signal });
        if (signal.aborted) break;
      }

      consumed += segment.length;
      const last = consumed === value.length;
      if (!await editTargets(segment, last)) break;
      if (!last && !signal.aborted) {
        await delay(typingDelay(segment, speed, variation, hesitationRate), undefined, { signal });
      }
    }
  } finally {
    if (undoOpen && !document.isClosed && document.version === version) {
      if (pendingTypo) {
        targets.forEach((target, index) => { target.range = pendingTypo[index]; });
        await editTargets('', true);
      } else {
        // Send a no-op edit to close the undo group after cancellation.
        await editor.edit(edit => edit.insert(editor.selection.active, ''), {
          undoStopBefore: false,
          undoStopAfter: true
        });
      }
    }
  }
}

function nearbyLetter(letter) {
  if (!/^[a-z]$/i.test(letter)) return undefined;
  const lower = letter.toLowerCase();
  const row = keyboardRows.find(keys => keys.includes(lower));
  const index = row.indexOf(lower);
  const neighbors = [row[index - 1], row[index + 1]].filter(Boolean);
  const replacement = neighbors[Math.floor(Math.random() * neighbors.length)];
  return letter === lower ? replacement : replacement.toUpperCase();
}

function randomBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function typingDelay(segment, speed, variation, hesitationRate) {
  const rhythm = 1 + (Math.random() * 2 - 1) * variation;
  let pause = 0;
  if (segment.includes('\n')) pause = 3.5;
  else if (/[.!?,:;]/.test(segment)) pause = 1.75;
  else if (/\s/.test(segment)) pause = 0.75;
  const hesitation = /\s/.test(segment) && Math.random() * 100 < hesitationRate
    ? randomBetween(200, 650) : 0;
  return Math.max(1, Math.round((rhythm + pause * variation) * 1000 / speed) + hesitation);
}

module.exports = { activate };
