create table orgs (
 id varchar(36) primary key, trial_until bigint not null, tier varchar(20) default 'TRIAL' not null,
 stripe_customer varchar(100) unique,subscription varchar(100) unique, paid_until bigint default 0 not null, sample boolean default true not null
);
create table members (
 email varchar(100) primary key, org varchar(36) references orgs(id) not null,
 display_name varchar(60) not null, password_hash varchar(100) not null, access_role varchar(12) not null,
 scope_id varchar(20), enabled boolean default true not null
);
create table invitations (
 digest varchar(64) primary key, org varchar(36) references orgs(id), email varchar(100) unique not null,
 access_role varchar(12) not null, scope_id varchar(20), expires bigint not null
);
create table areas (
 org varchar(36) references orgs(id), id varchar(20), name varchar(80) not null, region varchar(50) not null, division varchar(50) not null,
 rep varchar(80) not null, brand varchar(60) not null, zip varchar(5) not null,
 goal integer not null check(goal>0), revision integer default 0 not null, effective date not null,
 primary key(org,id), unique(org,zip)
);
create table accounts (
 org varchar(36) references orgs(id), id integer, name varchar(90) not null, kind varchar(3) not null, zip varchar(5) not null,
 direct varchar(20), potential integer not null, planned boolean default false not null,
 response varchar(20) default 'PENDING' not null,
 primary key(org,id),foreign key(org,direct) references areas(org,id)
);
create table revenue (
 org varchar(36),territory_id varchar(20),period date not null,
 retail integer not null check(retail>=0), institutional integer not null check(institutional>=0),
 nrx integer not null check(nrx>=0), refills integer not null check(refills>=0),
 primary key(org,territory_id,period),foreign key(org,territory_id) references areas(org,id)
);
alter table audit add column org varchar(36) references orgs(id);
create index audit_org on audit(org,id);
