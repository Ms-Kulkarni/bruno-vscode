import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, test } from 'vitest';
import {
  findOpenCollectionRoot,
  looksLikeOpenCollectionYaml,
  shouldApplyOpenCollectionLanguage
} from './opencollection-detect';

const tempDirs: string[] = [];

const makeTempDir = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bruno-oc-lang-'));
  tempDirs.push(dir);
  return dir;
};

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

const requestYaml = `info:
  name: Create User
  type: http
  seq: 1

http:
  method: POST
  url: https://example.com
  body:
    type: json
    data: |-
      {
        "name": "Jane"
      }
`;

describe('looksLikeOpenCollectionYaml', () => {
  test('recognizes request files', () => {
    expect(looksLikeOpenCollectionYaml(requestYaml)).toBe(true);
  });

  test('recognizes collection root files', () => {
    expect(looksLikeOpenCollectionYaml('opencollection: 1.0.0\ninfo:\n  name: Demo\n')).toBe(true);
  });

  test('recognizes environment files', () => {
    expect(looksLikeOpenCollectionYaml('name: Dev\nvariables:\n  - name: host\n    value: localhost\n')).toBe(true);
  });

  test('rejects unrelated yaml', () => {
    expect(looksLikeOpenCollectionYaml('services:\n  app:\n    image: nginx\n')).toBe(false);
  });
});

describe('findOpenCollectionRoot', () => {
  test('walks up to opencollection.yml and ignores bru collections', () => {
    const ocRoot = makeTempDir();
    const requestDir = path.join(ocRoot, 'users');
    fs.mkdirSync(requestDir);
    fs.writeFileSync(path.join(ocRoot, 'opencollection.yml'), 'opencollection: 1.0.0\n');

    expect(findOpenCollectionRoot(path.join(requestDir, 'create-user.yml'))).toBe(ocRoot);

    const bruRoot = makeTempDir();
    fs.writeFileSync(path.join(bruRoot, 'bruno.json'), '{"name":"x","type":"collection","version":"1"}');
    expect(findOpenCollectionRoot(path.join(bruRoot, 'login.yml'))).toBeNull();
  });
});

describe('shouldApplyOpenCollectionLanguage', () => {
  test('always applies to opencollection.yml', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'opencollection.yml');
    expect(shouldApplyOpenCollectionLanguage(filePath, 'opencollection: 1.0.0\n')).toBe(true);
  });

  test('applies to request yaml inside an OpenCollection', () => {
    const root = makeTempDir();
    const nested = path.join(root, 'users');
    fs.mkdirSync(nested);
    fs.writeFileSync(path.join(root, 'opencollection.yml'), 'opencollection: 1.0.0\n');
    const filePath = path.join(nested, 'create-user.yml');
    expect(shouldApplyOpenCollectionLanguage(filePath, requestYaml)).toBe(true);
  });

  test('does not steal docker-compose yaml even inside a collection', () => {
    const root = makeTempDir();
    fs.writeFileSync(path.join(root, 'opencollection.yml'), 'opencollection: 1.0.0\n');
    const filePath = path.join(root, 'docker-compose.yml');
    expect(shouldApplyOpenCollectionLanguage(filePath, 'services:\n  web:\n    image: nginx\n')).toBe(false);
  });

  test('does not apply to yaml outside a collection', () => {
    const dir = makeTempDir();
    const filePath = path.join(dir, 'create-user.yml');
    expect(shouldApplyOpenCollectionLanguage(filePath, requestYaml)).toBe(false);
  });
});
