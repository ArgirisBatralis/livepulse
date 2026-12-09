const MINUTE = 60_000;

export function createSeedEvents(now = Date.now()) {
  const at = (minutes) => new Date(now + minutes * MINUTE).toISOString();

  return [
    {
      id: 'evt-001',
      title: 'Frontend Architecture Meetup',
      category: 'Technology',
      startsAt: at(-40),
      endsAt: at(80),
      location: 'Athens',
      attendees: 184,
    },
    {
      id: 'evt-002',
      title: 'Cloud Engineering Conference',
      category: 'Technology',
      startsAt: at(2),
      endsAt: at(180),
      location: 'Thessaloniki',
      attendees: 320,
    },
    {
      id: 'evt-003',
      title: 'Product Design Workshop',
      category: 'Design',
      startsAt: at(-240),
      endsAt: at(-60),
      location: 'Patras',
      attendees: 96,
    },
    {
      id: 'evt-004',
      title: 'Data Visualization Summit',
      category: 'Data',
      startsAt: at(-55),
      endsAt: at(4),
      location: 'Heraklion',
      attendees: 142,
    },
    {
      id: 'evt-005',
      title: 'Mobile Development Day',
      category: 'Technology',
      startsAt: at(90),
      endsAt: at(300),
      location: 'Ioannina',
      attendees: 75,
    },
    {
      id: 'evt-006',
      title: 'Cybersecurity Bootcamp',
      category: 'Security',
      startsAt: at(-480),
      endsAt: at(-300),
      location: 'Larissa',
      attendees: 58,
    },
  ];
}
