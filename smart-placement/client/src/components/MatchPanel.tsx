import type { Match } from '../types'

export function MatchPanel({ match }: { match: Match }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-moss">
            {match.eligible ? 'Eligible' : 'Not eligible'}
          </p>
          <p className="font-display text-4xl text-ink">{match.score}</p>
          <p className="text-sm text-moss">Match score out of 100. The five factors below add up to this number.</p>
        </div>
        <div className="h-3 w-full max-w-xs overflow-hidden rounded-full bg-line">
          <div className="h-full bg-pine" style={{ width: `${Math.max(0, Math.min(100, match.score))}%` }} />
        </div>
      </div>
      {match.failedRules.length > 0 ? (
        <ul className="list-disc space-y-1 rounded-md border border-clay/40 bg-clay/10 px-5 py-3 text-sm text-clay">
          {match.failedRules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      ) : null}
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left text-moss">
            <th className="py-2 font-semibold">Factor</th>
            <th className="py-2 font-semibold">Weight</th>
            <th className="py-2 font-semibold">Earned</th>
            <th className="py-2 font-semibold">Why</th>
          </tr>
        </thead>
        <tbody>
          {match.factors.map((factor) => (
            <tr key={factor.key} className="border-b border-line align-top">
              <td className="py-2 pr-3 font-semibold">{factor.label}</td>
              <td className="py-2 pr-3">{factor.weight}</td>
              <td className="py-2 pr-3">{factor.earned}</td>
              <td className="py-2 text-moss">{factor.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <h3 className="mb-2 font-display text-lg">Skill gaps</h3>
        {match.skillGaps.length === 0 ? (
          <p className="text-sm text-moss">No required skill is missing or below the employer threshold.</p>
        ) : (
          <ul className="space-y-2">
            {match.skillGaps.map((gap) => (
              <li key={gap.skill} className="rounded-md border border-line bg-paper px-3 py-2 text-sm">
                <span className="font-semibold">{gap.skill}</span>
                <span className="text-moss">
                  {' '}
                  · {gap.status === 'missing' ? 'missing' : 'below threshold'} · {gap.studentProficiency}/
                  {gap.requiredProficiency} required
                </span>
                <p className="mt-1">{gap.advice}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
