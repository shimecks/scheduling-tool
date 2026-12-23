create table counties (
  id text primary key,
  name text not null,
  state text not null,
  state_name text not null,
  tz text not null,
  position int not null
);

create table caregivers (
  id int primary key,
  name text not null,
  role text not null check (role in ('aide', 'lpn', 'rn')),
  phone text not null,
  county_id text not null references counties,
  town text not null,
  lat double precision not null,
  lng double precision not null
);

create table licenses (
  caregiver_id int not null references caregivers,
  state text not null,
  primary key (caregiver_id, state)
);

-- Weekday: 1 = Monday to 5 = Friday. Times are minutes after midnight, local.
create table availability (
  caregiver_id int not null references caregivers,
  weekday int not null check (weekday between 1 and 5),
  start_min int not null,
  end_min int not null check (end_min > start_min),
  primary key (caregiver_id, weekday)
);

create table patients (
  id int primary key,
  name text not null,
  phone text not null,
  county_id text not null references counties,
  town text not null,
  lat double precision not null,
  lng double precision not null,
  care_level text not null check (care_level in ('aide', 'nurse')),
  start_of_care date not null,
  weekly_day int check (weekly_day between 1 and 5),
  regular_caregiver_id int references caregivers
);

create table visits (
  id int primary key,
  patient_id int not null references patients,
  type text not null check (type in ('intake', 'followup', 'weekly')),
  requires text not null check (requires in ('aide', 'nurse', 'rn')),
  visit_date date not null,
  window_start timestamptz not null,
  window_end timestamptz not null check (window_end >= window_start),
  duration_min int not null,
  status text not null check (status in (
    'open', 'offered', 'filled', 'arrived', 'pending', 'completed',
    'needs_manager', 'late', 'disputed', 'missed', 'cancelled'
  )),
  caregiver_id int references caregivers,
  planned_start timestamptz,
  arrived_at timestamptz,
  departed_at timestamptz,
  check (status not in ('filled', 'arrived', 'pending', 'completed') or caregiver_id is not null),
  check (status not in ('open', 'offered', 'needs_manager') or caregiver_id is null)
);
create index visits_by_date on visits (visit_date);
create index visits_by_caregiver on visits (caregiver_id, visit_date);
create index visits_by_patient on visits (patient_id, visit_date);

-- One row. The demo runs on its own clock so days can be skipped.
create table demo_clock (
  id int primary key default 1 check (id = 1),
  now timestamptz not null
);
