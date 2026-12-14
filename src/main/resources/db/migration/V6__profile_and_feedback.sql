alter table members add column phone varchar(16) unique;
alter table members add column organization varchar(100);
alter table members add column job_title varchar(80);
alter table members add column phone_verified boolean default false not null;
create table providers (
 provider varchar(10) not null, subject varchar(150) not null,
 email varchar(100) references members(email) not null,
 primary key(provider,subject), unique(provider,email)
);
create table feedback (
 id bigint generated always as identity primary key,
 received timestamp with time zone default current_timestamp,
 category varchar(20) not null, score integer not null check(score between 1 and 5),
 message varchar(1500) not null, reply_email varchar(100)
);
