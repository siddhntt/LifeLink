import { CalendarCheck, ClipboardCheck, MapPin, Package, Phone, QrCode, Search, ShieldCheck, Siren, Tent, Users } from 'lucide-react';

// What the "For blood banks" and "For NGOs" pages say. Keep every line true to what the app does today:
// if a feature changes, change it here. Each item in `needs` is [text, 'required' | 'optional'].

export const BLOOD_BANK_PAGE = {
  role: 'BLOOD_BANK',
  title: 'For blood banks',
  subtitle: 'Be found when people need blood, and keep donors coming back.',
  eyebrow: 'Blood banks',
  headline: 'Let people and hospitals see the stock you hold.',
  lead: 'List your blood stock, take donor appointments and record donations. When a hospital raises an emergency for a group you hold, it sees your stock straight away, with your phone number to call.',
  art: 'card-bank.svg',
  registerLabel: 'Register your blood bank',
  dashboardLabel: 'Go to your dashboard',
  orgName: 'a blood bank',
  features: [
    { icon: Package, title: 'Publish your stock', text: 'Add units by blood group with collection and expiry dates. Reserve or release units and mark stock expired. Expired units leave search by themselves.' },
    { icon: Search, title: 'Be found', text: 'You appear in public search and on the map, nearest first, with your phone number and the time you last updated your stock.' },
    { icon: Siren, title: 'Reach hospitals in an emergency', text: 'When a verified hospital raises a request for a group you hold, you appear in its nearby-stock list with a Call button.' },
    { icon: CalendarCheck, title: 'Take appointments', text: 'Open slots with a date, time and number of donors. Donors book, and you confirm, reject or complete each booking.' },
    { icon: ClipboardCheck, title: 'Record donations', text: 'Recording a donation updates the donor’s history and the date they can donate again: 90 days for men, 120 for others.' },
    { icon: Tent, title: 'List camps', text: 'Submit a camp for approval, then follow its status and find its check-in code under Camps.' },
  ],
  needs: [
    {
      title: 'Your account',
      items: [['Your name', 'required'], ['Your email address', 'required'], ['A password of at least 8 characters', 'required']],
      note: 'Choose “Blood bank” when you register. One account belongs to one blood bank.',
    },
    {
      title: 'Your blood bank',
      items: [
        ['Blood bank name', 'required'],
        ['Address, city and state', 'required'],
        ['Contact phone number', 'required'],
        ['Your location, shared from your browser while you are at the blood bank', 'required'],
        ['Registration or licence number', 'optional'],
        ['Contact email', 'optional'],
      ],
      note: 'Your phone number is shown to the public so people can call you.',
    },
    {
      title: 'Your stock',
      items: [['Blood group and number of units', 'required'], ['Expiry date', 'optional'], ['Collection date', 'optional']],
      note: 'Add expiry dates where you can. Units past their expiry are hidden from search.',
    },
  ],
  steps: [
    ['Create an account', 'Choose “Blood bank” and sign up with your email.'],
    ['Add your blood bank', 'Enter your details and allow your browser to share your location.'],
    ['Wait for verification', 'An administrator reviews your details. You can sign in meanwhile, but you appear in public search only once you are verified.'],
    ['Add your stock', 'Enter the units you hold, by blood group, with expiry dates.'],
    ['Keep it current', 'Update stock as units arrive, are used or expire, and confirm the appointments you receive.'],
  ],
  visibility: [
    { title: 'Anyone can see', items: ['Your name, address, city and phone number', 'Which blood groups you hold and how many units', 'When you last updated your stock'] },
    { title: 'Only you and administrators see', items: ['Your account details and email', 'Your registration number', 'The verification decision on your blood bank'] },
    { title: 'Donors’ details', items: ['You see the name and phone number of donors who book an appointment with you', 'You never see other donors', 'Hospitals and the public never see your donors'] },
  ],
  goodToKnow: [
    ['Whole blood only for now', 'The inventory form adds whole blood. Platelets and plasma are not offered in the app yet.'],
    ['Your numbers are only as good as your updates', 'Every search result shows when you last updated your stock, so hospitals know how far to trust it. They are asked to call you before anyone travels.'],
    ['One login per blood bank', 'Each blood bank has a single account today, so share the login only with the staff who update stock.'],
    ['LifeLink does not replace your own records', 'It is not e-RaktKosh and not blood bank management software. It is a way to be found, and to reach donors nearby.'],
    ['Changing your details', 'You can edit your name, address, phone and email under Profile at any time.'],
  ],
};

export const NGO_PAGE = {
  role: 'CAMP_ORGANIZER',
  title: 'For NGOs and camp organisers',
  subtitle: 'List your donation camp, fill it with donors nearby, and check them in on the day.',
  eyebrow: 'NGOs and camp organisers',
  headline: 'Get your camp listed, filled and checked in.',
  lead: 'Add a donation camp, have an administrator approve it, and donors close by can find it and register. On the day they check in with your camp code.',
  art: 'card-camp.svg',
  registerLabel: 'Register your organisation',
  dashboardLabel: 'Go to your camps',
  orgName: 'an NGO or camp organiser',
  features: [
    { icon: Tent, title: 'List your camps', text: 'Add the name, date, hours, address, map position, how many donors you expect and a short description.' },
    { icon: ShieldCheck, title: 'Approved before it goes public', text: 'An administrator verifies your organisation and approves each camp, so donors can trust what they see.' },
    { icon: MapPin, title: 'Be found', text: 'Approved camps appear on the Donation camps page, the home page, the nearby map and the dashboards of donors close by.' },
    { icon: Users, title: 'Take registrations', text: 'Donors register online. The places taken show on the camp page, and registration closes when the camp is full.' },
    { icon: QrCode, title: 'Check donors in', text: 'Each camp has a check-in code. Show it at the camp, and donors who registered enter it to check in. You find it under My camps.' },
    { icon: Phone, title: 'Be reachable', text: 'Donors can call your contact number straight from the camp page.' },
  ],
  needs: [
    {
      title: 'Your account',
      items: [['Your name', 'required'], ['Your email address', 'required'], ['A password of at least 8 characters', 'required']],
      note: 'Choose “NGO / camp organiser” when you register. One account belongs to one organisation.',
    },
    {
      title: 'Your organisation',
      items: [
        ['Organisation name', 'required'],
        ['Name of your representative', 'required'],
        ['Contact phone number', 'required'],
        ['Address, city and state', 'required'],
        ['Registration number', 'optional'],
        ['Contact email', 'optional'],
      ],
      note: 'Your phone number appears on your camps as “Call organiser”.',
    },
    {
      title: 'Each camp',
      items: [
        ['Camp name and date', 'required'],
        ['Start and end time', 'required'],
        ['Address, city and state', 'required'],
        ['Position on the map', 'required'],
        ['How many donors you expect', 'required'],
        ['Short description', 'optional'],
      ],
      note: 'If you are not at the venue, choose the nearest city for the map position. Donors still see the address you type.',
    },
  ],
  steps: [
    ['Create an account', 'Choose “NGO / camp organiser” and sign up with your email.'],
    ['Register your organisation', 'Enter your organisation’s details.'],
    ['Wait for verification', 'An administrator verifies your organisation.'],
    ['Submit a camp', 'Add the camp’s details. It is saved as waiting for approval.'],
    ['Wait for approval', 'Once an administrator approves it, the camp is public and donors can register.'],
    ['Check donors in', 'On the day, show the camp code and donors who registered check themselves in.'],
  ],
  visibility: [
    { title: 'Anyone can see', items: ['Each approved camp: where, when, how many places are taken', 'Your organisation’s name', 'Your contact number, as “Call organiser”'] },
    { title: 'Only you and administrators see', items: ['Camps waiting for approval, and the decision on each', 'Your camps’ check-in codes (you)', 'Your account details'] },
    { title: 'Donors who register', items: ['You see how many donors registered, not who they are', 'Donor details are never shown to the public'] },
  ],
  goodToKnow: [
    ['A licensed blood bank collects the blood', 'In India blood can only be collected by a licensed blood centre, so plan your camp with one. LifeLink does not arrange this.'],
    ['Donations are recorded by blood banks', 'Organisers do not record donations in LifeLink. The blood bank that collects the blood does.'],
    ['Check the details before you submit', 'A camp cannot be edited in the app after you submit it yet.'],
    ['One login per organisation', 'Each organisation has a single account today.'],
    ['Blood banks can list camps too', 'A blood bank lists its own camps from its dashboard. You do not need an NGO account for that.'],
  ],
};
