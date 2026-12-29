import fs from 'node:fs'

export const data = {
  // los comentarios no están permitidos
  total: fs.readFileSync('secreto.txt', 'utf8'),
  calculo: 1 + 2
} as const
