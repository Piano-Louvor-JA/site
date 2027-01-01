;(() => {
  const u = JSON.parse(localStorage.user_data)
  u['onboarding.state'] = {
    completedAt: new Date().toISOString(),
    freshInstall: false,
    reminderSnoozedUntil: null,
    reminderDismissed: true,
  }
  let n = 0
  const mk = (type, name, extra = {}) => ({
    id: 'demo-' + ++n,
    type,
    name,
    subtitle: '',
    done: false,
    durationMs: 0,
    accentColor: '',
    categoryId: null,
    ...extra,
  })
  const f = (x) => '/dev/shm/Culto-Demo/' + x
  const a = mk('category', 'Escola Sabatina', { startTime: '09:00', endTime: '10:15' })
  const b = mk('category', 'Culto Divino', { startTime: '10:30', endTime: '12:00' })
  const A = (t, name, e = {}) => mk(t, name, { categoryId: a.id, ...e })
  const B = (t, name, e = {}) => mk(t, name, { categoryId: b.id, ...e })
  const items = [
    a,
    A('annotation', 'Boas-vindas', {
      subtitle: 'Sejam bem-vindos',
      notesHtml: '<p>Sejam bem-vindos</p>',
    }),
    A('video', 'Informativo Mundial', { filePath: f('informativo.mp4'), durationMs: 300000 }),
    A('audio', 'Fundo para oração', { filePath: f('oracao.mp3'), durationMs: 180000 }),
    A('images', 'Fotos da semana', {
      filePath: f('foto1.png'),
      filePaths: [f('foto1.png'), f('foto2.png')],
    }),
    b,
    B('pdf', 'Boletim', { filePath: f('boletim.pdf') }),
    B('presentation', 'Apresentação do sermão', {
      filePath: f('sermao.pptx'),
      presentationEngine: 'auto',
    }),
    B('online_video', 'Vídeo missionário', {
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      durationMs: 240000,
    }),
    B('site', 'Site da igreja', { url: 'https://www.adventistas.org' }),
    B('timers', 'Contagem para o culto', { timerTool: 'countdown', durationMs: 300000 }),
    B('other_files', 'Roteiro da plataforma', { filePath: f('roteiro.txt'), durationMs: 60000 }),
  ]
  const s = u['liturgy.state.pt']
  s.weekdays = {
    sunday: [],
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: items,
  }
  s.daySessionTimes = { ...s.daySessionTimes, saturday: { startTime: '09:00', endTime: '12:00' } }
  localStorage.user_data = JSON.stringify(u)
  s.deletionLocks = {}
  delete u['liturgy.sidebarOpen']
  s.broadcastNotes = {}
  s.notes = {}
  localStorage.user_data = JSON.stringify(u)
  location.reload()
  return items.length
})()
