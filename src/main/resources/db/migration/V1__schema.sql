create table territory (
 id varchar(20) primary key, name varchar(80) not null, region varchar(50) not null, division varchar(50) not null,
 rep varchar(80) not null, brand varchar(60) not null, zip varchar(5) unique not null,
 goal integer not null check(goal>0), revision integer default 0 not null, effective date not null
);
create table customer (
 id integer primary key, name varchar(90) not null, kind varchar(3) not null, zip varchar(5) not null,
 direct varchar(20) references territory(id), potential integer not null, planned boolean default false not null
);
create table sales (
 territory_id varchar(20) references territory(id), period date not null,
 retail integer not null check(retail>=0), institutional integer not null check(institutional>=0),
 nrx integer not null check(nrx>=0), refills integer not null check(refills>=0),
 primary key(territory_id, period)
);
create table audit (
 id bigint generated always as identity primary key, happened timestamp with time zone default current_timestamp,
 actor varchar(100), detail varchar(600)
);
