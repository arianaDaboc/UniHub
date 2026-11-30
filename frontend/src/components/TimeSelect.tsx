export const EUROPEAN_TIMES = Array.from(
  { length: 48 },
  (_, index) => `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`,
)

export function TimeSelect({ name, label }: { name: string; label: string }) {
  return (
    <select name={name} required defaultValue="" aria-label={label}>
      <option value="" disabled>
        {label}
      </option>
      {EUROPEAN_TIMES.map((time) => (
        <option value={time} key={time}>
          {time}
        </option>
      ))}
    </select>
  )
}
