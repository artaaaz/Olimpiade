export function isValidAgendaRange(startAt: Date, endAt: Date) {
  return Number.isFinite(startAt.getTime()) && Number.isFinite(endAt.getTime()) && endAt.getTime() >= startAt.getTime();
}

export function overlapsAgendaRange(agendaStart: Date, agendaEnd: Date, rangeStart: Date, rangeEnd: Date) {
  return agendaEnd >= rangeStart && agendaStart <= rangeEnd;
}
