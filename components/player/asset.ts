/**
 * Lecteur de https://github.com/cihataykas/talktofit-3d-exercises (MIT, assets/exercises/LICENSE.txt).
 * skin.ts est repris tel quel. index.ts et paint.ts ont en plus l’option `files`, le rouge et le jaune des muscles,
 * les reflets et le matériel sombre. Ce fichier lit nos données allégées :
 * gzip de [uint32 début du contenu][en-tête JSON][contenu], nombres à virgule stockés sur 8 ou 16 bits.
 */

export type Sex = 'male' | 'female'
export type Vec3 = [number, number, number]

export interface Framing {
  center: Vec3
  from: Vec3
  height: number
  width: number
  radius?: number
}

export interface Header {
  /** Avec une échelle, la section contient des entiers signés à multiplier par elle. */
  layout: Record<string, [offset: number, bytes: number, scale?: number, size?: 1 | 2]>
  counts: number[]
  colors: number[]
}

export interface ClipHeader extends Header {
  rig: string
  fps: number
  paths: Record<string, string>
  offsets?: string[]
  timings?: Record<string, string>
  overheadSwitch?: string
  prop?: string
  propJoints?: string[]
  stationary?: string
  pieces?: [string, number, number, number, number, number, number, number][]
  rigid?: string[]
  parts?: number[][]
  water?: number
  shadows?: [number, number, number, number][]
  camera: Framing
  guides?: Record<string, Framing>
  /** Part de chaque muscle, le plus sollicité vaut 1. */
  share: number[]
  /** Noms des muscles, dans le même ordre. */
  muscles: string[]
}

export interface RigHeader extends Header {
  joints: string[]
}

type Numbers = Float32Array | Uint16Array | Uint8Array
type Maker<T extends Numbers> = {
  new (buffer: ArrayBuffer, offset: number, length: number): T
  BYTES_PER_ELEMENT: number
}

export class Asset<H extends Header = Header> {
  constructor(readonly header: H, private readonly bytes: ArrayBuffer, private readonly start: number) {}

  has(key: string) {
    return key in this.header.layout
  }

  array<T extends Numbers>(key: string, Type: Maker<T>): T {
    const span = this.header.layout[key]
    if (!span) throw new Error(`Missing section "${key}"`)
    return new Type(this.bytes, this.start + span[0], span[1] / Type.BYTES_PER_ELEMENT)
  }

  floats(key: string): Float32Array {
    const [offset, size, scale, width] = this.header.layout[key] ?? []
    if (scale === undefined) return this.array(key, Float32Array)
    const from = this.start + offset
    const small = width === 1 ? new Int8Array(this.bytes, from, size) : new Int16Array(this.bytes, from, size / 2)
    return Float32Array.from(small, (n) => n * scale)
  }
}

export function read<H extends Header>(bytes: ArrayBuffer) {
  const start = new DataView(bytes).getUint32(0, true)
  return new Asset(JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, start - 4))) as H, bytes, start)
}

/** `files` donne l’adresse de chaque fichier utile à un mouvement, par exemple « shared/bar-heavy ». */
export class Library {
  constructor(private readonly files: Record<string, string>) {}

  clip(id: string, _sex: Sex, signal?: AbortSignal) {
    return this.open<ClipHeader>(`clips/${id}`, signal)
  }

  rig(name: string) {
    return this.open<RigHeader>(`shared/${name}`)
  }

  equipment(name: string) {
    return this.open<Header>(`shared/${name}`)
  }

  skin(_sex: Sex) {
    return this.files['shared/skin']
  }

  private async open<H extends Header>(name: string, signal?: AbortSignal) {
    const response = await fetch(this.files[name], { signal })
    if (!response.ok) throw new Error(`${response.status} for ${name}`)
    const plain = (await response.blob()).stream().pipeThrough(new DecompressionStream('gzip'))
    return read<H>(await new Response(plain).arrayBuffer())
  }
}
