import * as v from 'valibot'

/** A string with something in it, trimmed of the space around it. */
export const nonEmpty = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, 'must not be empty'),
)

/**
 * `schema` reading a YAML mapping. A list is not a mapping, however many
 * entries it holds.
 */
export function mapping<TSchema extends v.GenericSchema>(schema: TSchema) {
  return v.pipe(
    v.unknown(),
    v.check(input => !Array.isArray(input), 'must be a mapping'),
    schema,
  )
}

/**
 * `value` read by `schema`, or an error naming its source, and each problem
 * by where it sits in the value.
 */
export function parseWith<TSchema extends v.GenericSchema>(
  where: string,
  schema: TSchema,
  value: unknown,
): v.InferOutput<TSchema> {
  const result = v.safeParse(schema, value)
  if (result.success) return result.output
  const problems = result.issues.map(issue => {
    const path = v.getDotPath(issue)
    return path ? `${path}: ${issue.message}` : issue.message
  })
  throw new Error(`${where}: ${problems.join('; ')}`)
}
