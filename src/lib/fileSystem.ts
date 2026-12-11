import { save, open } from '@tauri-apps/plugin-dialog';
import { writeTextFile, readTextFile } from '@tauri-apps/plugin-fs';

// Menyimpan dokumen (dengan dialog baru)
export async function saveDocument(content: string) {
  try {
    const filePath = await save({
      filters: [
        { name: 'Tulist Document', extensions: ['tulist'] },
        { name: 'Markdown', extensions: ['md'] },
        { name: 'HTML', extensions: ['html'] }
      ],
      defaultPath: 'Dokumen Tanpa Judul.tulist'
    });

    if (filePath) {
      let finalPath = filePath;
      if (!finalPath.match(/\.(tulist|md|html)$/i)) {
        finalPath += '.tulist';
      }
      await writeTextFile(finalPath, content);
      return finalPath;
    }
  } catch (error) {
    console.error('Gagal menyimpan file:', error);
    alert(`Error saat menyimpan: ${error}`);
  }
  return null;
}

// Menyimpan dokumen secara langsung (tanpa dialog, untuk autosave)
export async function saveDocumentSilent(path: string, content: string) {
  try {
    await writeTextFile(path, content);
    return true;
  } catch (error) {
    console.error('Gagal autosave:', error);
    return false;
  }
}

// Membuka dokumen
export async function openDocument() {
  try {
    const filePath = await open({
      multiple: false,
      directory: false,
      filters: [
        { name: 'Tulist Document', extensions: ['tulist', 'md', 'html'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (filePath) {
      const content = await readTextFile(filePath as string);
      return { content, filePath: filePath as string };
    }
  } catch (error) {
    console.error('Gagal membuka file:', error);
    alert(`Error saat membuka: ${error}`);
  }
  return null;
}