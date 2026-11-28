import { contextBridge, ipcRenderer } from 'electron'
import type { ContactInput, ContactsApi } from '../shared/types'

const api: ContactsApi = {
  list: (search) => ipcRenderer.invoke('contacts:list', search),
  get: (id) => ipcRenderer.invoke('contacts:get', id),
  create: (contact: ContactInput) => ipcRenderer.invoke('contacts:create', contact),
  update: (id, contact) => ipcRenderer.invoke('contacts:update', id, contact),
  delete: (id) => ipcRenderer.invoke('contacts:delete', id)
}

contextBridge.exposeInMainWorld('contacts', api)
