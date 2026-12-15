import { createServer, type Server } from 'node:http'
import { ADA, sessionFor } from './token'

export const PASSWORD = 'right-password'

/** A stand-in for Supabase Auth on this machine: password sign-in, sign-out, and a refused token refresh. */
export function startFakeSupabase(port = 54321): Promise<Server> {
  const server = createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] ?? '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    if (req.method === 'OPTIONS') return void res.writeHead(204).end()
    const url = new URL(req.url ?? '/', `http://localhost:${port}`)
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      const send = (status: number, data?: object) =>
        void res.writeHead(status, { 'Content-Type': 'application/json' }).end(data && JSON.stringify(data))
      if (url.pathname === '/auth/v1/logout') return send(204)
      const grant = url.searchParams.get('grant_type')
      if (url.pathname === '/auth/v1/token' && grant === 'password') {
        const { email, password } = JSON.parse(body)
        if (email === ADA.email && password === PASSWORD) return send(200, sessionFor(ADA))
        return send(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
      }
      return send(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' })
    })
  })
  return new Promise((resolve) => server.listen(port, () => resolve(server)))
}
