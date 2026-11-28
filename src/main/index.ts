import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import {
  closeDatabase,
  createContact,
  deleteContact,
  getContact,
  initDatabase,
  listContacts,
  updateContact
} from './db'
import type { ContactInput } from '../shared/types'

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 900,
    minHeight: 600,
    title: 'Contacts',
    show: false,
    backgroundColor: '#1a2332',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  win.once('ready-to-show', () => win.show())

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerIpc(): void {
  ipcMain.handle('contacts:list', (_event, search?: string) => listContacts(search))
  ipcMain.handle('contacts:get', (_event, id: number) => getContact(id))
  ipcMain.handle('contacts:create', (_event, contact: ContactInput) =>
    createContact(contact)
  )
  ipcMain.handle('contacts:update', (_event, id: number, contact: ContactInput) =>
    updateContact(id, contact)
  )
  ipcMain.handle('contacts:delete', (_event, id: number) => deleteContact(id))
}

app.whenReady().then(async () => {
  try {
    await initDatabase()
  } catch (error) {
    console.error('Failed to connect to PostgreSQL:', error)
    app.quit()
    return
  }

  registerIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', async () => {
  await closeDatabase()
})
