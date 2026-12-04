// Configuração comum do toolkit sanitizado da demonstração 2.8.
// Nenhum segredo é armazenado aqui: credenciais e estado ficam em KT_DEMO_STATE_DIR.
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const scriptDir = path.dirname(fileURLToPath(import.meta.url));
export const repo = path.resolve(process.env.KT_DEMO_REPO || path.join(scriptDir, '..', '..'));
export const stateDir = path.resolve(process.env.KT_DEMO_STATE_DIR || path.join(scriptDir, 'private'));
export const base = process.env.KT_DEMO_BASE || '638e94f0dfcedf029f26a3fe9833f9d0b61ade86';
export const port = Number(process.env.KT_DEMO_PORT || 18088);
export const url = process.env.KT_DEMO_URL || `http://127.0.0.1:${port}`;
export const dockerBin = process.env.KT_DEMO_DOCKER_BIN || 'docker';
export const javaBin = process.env.KT_DEMO_JAVA_BIN || 'java';
export const dbName = process.env.KT_DEMO_DB_NAME || 'kt_demo_28';
export const dbUser = process.env.KT_DEMO_DB_USER || 'kt_demo_28';
export const containerPrefix = process.env.KT_DEMO_CONTAINER_PREFIX || 'kt-demo-28-';
export const volumePrefix = process.env.KT_DEMO_VOLUME_PREFIX || 'kt-demo-28-data-';
export const jarName = process.env.KT_DEMO_JAR_NAME || 'kitchen-table-demo-2-8.jar';
export const privateFile = path.join(stateDir, 'private.json');
export const stateFile = path.join(stateDir, 'estado.json');
export const lockFile = path.join(stateDir, 'execucao.lock');
export const stopFile = path.join(stateDir, 'parar.sinal');
export const accessFile = path.join(stateDir, 'ACESSOS-TESTE.md');
export const runtimeDir = path.join(stateDir, 'runtime');
export const logsDir = path.join(stateDir, 'logs');
