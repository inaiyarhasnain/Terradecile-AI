alter table members add column auth_version integer default 0 not null;
create table identity_codes (
 email varchar(100) not null, purpose varchar(10) not null, digest varchar(64) not null,
 expires bigint not null, primary key(email,purpose)
);
