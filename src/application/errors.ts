/** A link or backup file that cannot be opened: broken, or made by a newer version of the app. */
export class UnreadableError extends Error {
  constructor(readonly reason: 'damaged' | 'newer') {
    super(`Unreadable data: ${reason}`)
    this.name = 'UnreadableError'
  }
}

export class NotFoundError extends Error {
  constructor(readonly entity: 'bean' | 'brew' | 'option', id: string) {
    super(`No ${entity} with id ${id}`)
    this.name = 'NotFoundError'
  }
}
