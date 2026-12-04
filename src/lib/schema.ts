import * as v from 'valibot'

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
