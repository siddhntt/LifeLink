// Single source of truth for every link in the navbar, footer and call-to-action buttons.
// Change a route here and the whole site follows; no page keeps its own copy.

export const ROLE_HOME = {
  DONOR: '/donor/dashboard',
  HOSPITAL: '/hospital/dashboard',
  BLOOD_BANK: '/blood-bank/dashboard',
  CAMP_ORGANIZER: '/camps/manage',
  ADMIN: '/admin/dashboard',
};

export const registerPath = (role) => `/register?role=${role}`;

export const ROLE_NAV = {
  DONOR: [
    { to: '/donor/dashboard', label: 'Dashboard' },
    { to: '/donor/appointments', label: 'Appointments' },
    { to: '/donor/history', label: 'History' },
    { to: '/camps', label: 'Camps' },
    { to: '/donor/notifications', label: 'Alerts' },
    { to: '/donor/profile', label: 'Profile' },
  ],
  HOSPITAL: [
    { to: '/hospital/dashboard', label: 'Dashboard' },
    { to: '/hospital/requests', label: 'Emergencies' },
    { to: '/hospital/requests/new', label: 'New emergency', highlight: true },
    { to: '/hospital/blood-requests', label: 'Blood requests' },
    { to: '/blood-search', label: 'Find blood' },
    { to: '/hospital/profile', label: 'Profile' },
  ],
  BLOOD_BANK: [
    { to: '/blood-bank/dashboard', label: 'Dashboard' },
    { to: '/blood-bank/inventory', label: 'Inventory' },
    { to: '/blood-bank/appointments', label: 'Appointments' },
    { to: '/blood-bank/donations', label: 'Donations' },
    { to: '/camps/manage', label: 'Camps' },
    { to: '/blood-bank/profile', label: 'Profile' },
  ],
  CAMP_ORGANIZER: [
    { to: '/camps/manage', label: 'My camps' },
    { to: '/camps', label: 'All camps' },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Dashboard' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/verification', label: 'Verification' },
    { to: '/admin/flagged', label: 'Flagged' },
  ],
};

// The one button a person most likely wants, by who they are. Used by the home page and call-outs.
export function primaryCta(user) {
  if (!user) return { to: registerPath('DONOR'), label: 'Become a donor' };
  const byRole = {
    DONOR: { to: ROLE_HOME.DONOR, label: 'Your dashboard' },
    HOSPITAL: { to: '/hospital/requests/new', label: 'Raise an emergency request' },
    BLOOD_BANK: { to: '/blood-bank/inventory', label: 'Update your stock' },
    CAMP_ORGANIZER: { to: '/camps/manage', label: 'Manage your camps' },
    ADMIN: { to: ROLE_HOME.ADMIN, label: 'Admin dashboard' },
  };
  return byRole[user.role] || { to: '/', label: 'Home' };
}

// What a visitor who is not signed in sees in the navbar.
export const PUBLIC_NAV = [
  {
    label: 'Find blood',
    items: [
      { to: '/emergency', label: 'Need blood now', note: 'Check stock, then reach donors', highlight: true },
      { to: '/blood-search', label: 'Blood bank stock', note: 'Search by group and place' },
      { to: '/nearby', label: 'Nearby on a map', note: 'Banks, hospitals and camps' },
    ],
  },
  {
    label: 'Donate',
    items: [
      { to: registerPath('DONOR'), label: 'Become a donor' },
      { to: '/donate', label: 'Can I donate?' },
      { to: '/camps', label: 'Donation camps' },
    ],
  },
  { label: 'Camps', to: '/camps' },
  {
    label: 'Organisations',
    items: [
      { to: '/blood-banks', label: 'For blood banks', note: 'Stock, appointments, donations' },
      { to: '/ngos', label: 'For NGOs and camp organisers', note: 'List camps and take registrations' },
      { to: registerPath('HOSPITAL'), label: 'For hospitals', note: 'Register to raise emergency requests' },
    ],
  },
  {
    label: 'Learn',
    items: [
      { to: '/about', label: 'How LifeLink works' },
      { to: '/faqs', label: 'FAQs' },
    ],
  },
];

// Links a signed-in person still needs from the public site.
export const EXPLORE_LINKS = [
  { to: '/emergency', label: 'Need blood now' },
  { to: '/blood-search', label: 'Blood bank stock' },
  { to: '/camps', label: 'Donation camps' },
];

export function footerColumns(user) {
  const columns = [
    {
      title: 'Find blood',
      links: [
        { to: '/emergency', label: 'Need blood now' },
        { to: '/blood-search', label: 'Blood bank stock' },
        { to: '/nearby', label: 'Nearby on a map' },
      ],
    },
    {
      title: 'Donate',
      links: [
        user?.role === 'DONOR' && { to: ROLE_HOME.DONOR, label: 'Your dashboard' },
        !user && { to: registerPath('DONOR'), label: 'Become a donor' },
        { to: '/donate', label: 'Can I donate?' },
        { to: '/camps', label: 'Donation camps' },
      ].filter(Boolean),
    },
    user
      ? { title: 'Your account', links: ROLE_NAV[user.role] || [] }
      : {
          title: 'Organisations',
          links: [
            { to: '/blood-banks', label: 'For blood banks' },
            { to: '/ngos', label: 'For NGOs and camp organisers' },
            { to: registerPath('HOSPITAL'), label: 'Register a hospital' },
            { to: '/login', label: 'Organisation sign-in' },
          ],
        },
    {
      title: 'Good to know',
      links: [
        { to: '/about', label: 'About LifeLink' },
        ...(user ? [{ to: '/blood-banks', label: 'For blood banks' }, { to: '/ngos', label: 'For NGOs and camp organisers' }] : []),
        { to: '/faqs', label: 'FAQs' },
        { to: '/privacy', label: 'Privacy' },
        { to: '/terms', label: 'Terms' },
        { to: '/accessibility', label: 'Accessibility' },
      ],
    },
  ];
  return columns;
}

// The role a link such as /register?role=HOSPITAL may preselect.
export const REGISTER_ROLES = [
  {
    value: 'DONOR', label: 'Blood donor', noun: 'donor',
    blurb: 'Get alerted when a hospital near you needs your blood group.',
    signIn: 'See your alerts, appointments and donation history.',
    after: ['Respond to emergency alerts', 'Book appointments and camps', 'Check when you can donate again'],
  },
  {
    value: 'HOSPITAL', label: 'Hospital', noun: 'hospital',
    blurb: 'Raise emergency requests once an admin has verified you.',
    signIn: 'Raise emergency requests and follow donors on their way.',
    after: ['Raise an emergency request', 'See nearby blood bank stock', 'Track donors live'],
  },
  {
    value: 'BLOOD_BANK', label: 'Blood bank', noun: 'blood bank', info: '/blood-banks',
    blurb: 'List your stock so people can find it.',
    signIn: 'Update your stock, confirm appointments and record donations.',
    after: ['Update stock and expiry dates', 'Confirm donor appointments', 'Record donations and list camps'],
  },
  {
    value: 'CAMP_ORGANIZER', label: 'NGO / camp organiser', noun: 'NGO or camp organiser', info: '/ngos',
    blurb: 'Run donation camps near you.',
    signIn: 'List camps, see their approval status and get your check-in codes.',
    after: ['Submit camps for approval', 'See registrations and approval status', 'Get each camp’s check-in code'],
  },
];

export const roleOption = (value) => REGISTER_ROLES.find((r) => r.value === value) || REGISTER_ROLES[0];
export const loginPath = (role) => `/login?role=${role}`;
