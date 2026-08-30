import fs from 'fs';
import path from 'path';

export const OPENCOLLECTION_LANGUAGE_ID = 'opencollection';

const YAML_EXTENSIONS = new Set(['.yml', '.yaml']);
const OPENCOLLECTION_ROOT_FILES = new Set(['opencollection.yml', 'opencollection.yaml']);
const BRU_CONFIG_FILE = 'bruno.json';
const EXCLUDED_PATH_SEGMENTS = new Set(['.github', 'node_modules']);
const MAX_PARENT_WALK = 32;

const OPENCOLLECTION_REQUEST_BLOCK = /^(http|graphql|grpc|websocket|runtime|settings):\s*$/m;
const OPENCOLLECTION_INFO_TYPE = /type:\s*(http|graphql|grpc|ws|folder|collection)\b/m;
const OPENCOLLECTION_ENVIRONMENT_NAME = /^name:\s.+$/m;

export function isYamlFilePath(filePath: string): boolean {
  return YAML_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

export function looksLikeOpenCollectionYaml(contents: string): boolean {
  const sample = contents.slice(0, 8000);
  if (/^opencollection:\s*/m.test(sample)) {
    return true;
  }
  if (/^info:\s*$/m.test(sample) && (OPENCOLLECTION_REQUEST_BLOCK.test(sample) || OPENCOLLECTION_INFO_TYPE.test(sample))) {
    return true;
  }
  if (OPENCOLLECTION_ENVIRONMENT_NAME.test(sample) && /^variables:\s*$/m.test(sample)) {
    return true;
  }
  return false;
}

export function findOpenCollectionRoot(filePath: string): string | null {
  let dir = path.dirname(filePath);
  const { root } = path.parse(dir);

  for (let i = 0; i < MAX_PARENT_WALK && dir && dir !== root; i++) {
    const base = path.basename(dir).toLowerCase();
    if (EXCLUDED_PATH_SEGMENTS.has(base)) {
      return null;
    }

    if (fs.existsSync(path.join(dir, BRU_CONFIG_FILE))) {
      return null;
    }

    for (const rootFile of OPENCOLLECTION_ROOT_FILES) {
      if (fs.existsSync(path.join(dir, rootFile))) {
        return dir;
      }
    }

    dir = path.dirname(dir);
  }

  return null;
}

export function shouldApplyOpenCollectionLanguage(filePath: string, contents: string): boolean {
  if (!isYamlFilePath(filePath)) {
    return false;
  }

  const segments = filePath.split(/[/\\]/).map((segment) => segment.toLowerCase());
  if (segments.some((segment) => EXCLUDED_PATH_SEGMENTS.has(segment))) {
    return false;
  }

  const basename = path.basename(filePath).toLowerCase();
  if (OPENCOLLECTION_ROOT_FILES.has(basename)) {
    return true;
  }

  if (!findOpenCollectionRoot(filePath)) {
    return false;
  }

  return looksLikeOpenCollectionYaml(contents);
}
