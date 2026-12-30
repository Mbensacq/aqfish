import { BoxGeometry, type BufferGeometry } from 'three';

/**
 * Copie sans index, sans normales ni coordonnées de texture de `indexed`, qui est libérée : un
 * seul tampon WebGL (les positions) en plus de celui des matrices d'instances. Pour les couches
 * à couleur plate (`MeshBasicMaterial`), qui n'éclairent ni ne texturent.
 */
export function positionsOnly(indexed: BufferGeometry): BufferGeometry {
  const geometry = indexed.toNonIndexed();
  indexed.dispose();
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  return geometry;
}

/** Cube de côté 1 centré sur l'origine, positions seules (`positionsOnly`). */
export function bareCube(): BufferGeometry {
  return positionsOnly(new BoxGeometry(1, 1, 1));
}
