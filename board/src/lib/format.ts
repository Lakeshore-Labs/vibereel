const seconds = new Intl.NumberFormat(undefined, { minimumIntegerDigits: 2, minimumFractionDigits: 1, maximumFractionDigits: 1 })

// A time in the film, as minutes and seconds to a tenth: 0:09.8.
export function timecode(time: number) {
  const minutes = Math.floor(time / 60)
  return `${minutes}:${seconds.format(Math.floor((time - minutes * 60) * 10) / 10)}`
}

export const beatName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1).replace(/[-_]/g, " ")

const list = new Intl.ListFormat(undefined, { style: "long", type: "conjunction" })
export const joined = (items: string[]) => list.format(items)

export const when = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso))

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
