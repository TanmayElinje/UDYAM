// UDYAM site settings + project data. This is the only file you need to edit.
// One block per participating team. Copy a block to add a team.
//   id      : short unique code, used in the stall QR link (letters, numbers, dashes)
//   video   : YouTube (unlisted is fine) or Google Drive link ("Anyone with the link" can view). Leave '' if none.
//   code    : GitHub / demo link, optional. Leave '' to hide.
//   members : optional; leave [] to hide names.
//   finalist: set to true for the 5 Pitch Day teams after Day 1 voting (they appear in the panel feedback app).

const EVENT = {
  title: 'UDYAM',
  subtitle: 'Project Showcase',
  edition: '', // e.g. 'Exhibition: 12 Aug 2027 • C-DAC Kharghar'
  endpoint: 'PASTE_APPS_SCRIPT_WEB_APP_URL_HERE', // Web app URL of apps-script/Code.gs (used by voting + feedback)
};

const PROJECTS = [
  {
    id: 'sample-1',
    title: 'Sample Project One',
    course: 'AI',
    members: ['Student A', 'Student B', 'Student C'],
    problem: 'One or two lines on the problem and who faces it.',
    solution: 'One or two lines on what the team built.',
    tech: ['Python', 'PyTorch', 'FastAPI', 'React'],
    video: 'https://youtu.be/YOUR_VIDEO_ID',
    code: 'https://github.com/example/project-one',
    finalist: false,
  },
  {
    id: 'sample-2',
    title: 'Sample Project Two',
    course: 'BDA',
    members: ['Student D', 'Student E'],
    problem: 'One or two lines on the problem and who faces it.',
    solution: 'One or two lines on what the team built.',
    tech: ['Spark', 'Kafka', 'PostgreSQL'],
    video: '',
    code: '',
    finalist: false,
  },
];
