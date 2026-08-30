import * as vscode from 'vscode';
import {
  OPENCOLLECTION_LANGUAGE_ID,
  shouldApplyOpenCollectionLanguage
} from './opencollection-detect';

function applyLanguage(document: vscode.TextDocument): void {
  if (document.uri.scheme !== 'file') {
    return;
  }
  if (document.languageId === OPENCOLLECTION_LANGUAGE_ID) {
    return;
  }
  if (document.languageId !== 'yaml' && document.languageId !== 'plaintext') {
    return;
  }

  const autoDetect = vscode.workspace.getConfiguration('bruno').get<boolean>('opencollection.autoDetectLanguage', true);
  if (!autoDetect) {
    return;
  }

  if (!shouldApplyOpenCollectionLanguage(document.uri.fsPath, document.getText())) {
    return;
  }

  void vscode.languages.setTextDocumentLanguage(document, OPENCOLLECTION_LANGUAGE_ID);
}

export function registerOpenCollectionLanguage(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(applyLanguage),
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) {
        applyLanguage(editor.document);
      }
    })
  );

  for (const document of vscode.workspace.textDocuments) {
    applyLanguage(document);
  }
}
