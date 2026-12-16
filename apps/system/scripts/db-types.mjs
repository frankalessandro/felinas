// Genera src/types/database.ts desde la base local de docker (pnpm db:up), que tiene las migraciones
// del repo. Escribe el archivo solo si la CLI respondió bien: un fallo no deja los tipos vacíos.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const LOCAL_DB_URL = 'postgresql://postgres:postgres@localhost:54329/postgres'
const target = fileURLToPath(new URL('../src/types/database.ts', import.meta.url))

let types
try {
  types = execFileSync('supabase', ['gen', 'types', 'typescript', '--db-url', LOCAL_DB_URL, '--schema', 'public'], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
} catch {
  console.error('No se pudieron generar los tipos. ¿Está instalada la CLI de Supabase (supabase/README.md) y arriba la base local (pnpm db:up)?')
  process.exit(1)
}

if (!types.includes('export type Database')) {
  console.error('La CLI no devolvió tipos válidos; database.ts no se tocó.')
  process.exit(1)
}

writeFileSync(target, types)
console.log('Tipos actualizados en src/types/database.ts')
