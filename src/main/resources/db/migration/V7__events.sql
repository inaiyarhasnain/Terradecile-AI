create table event_outbox (
 id varchar(36) primary key, org varchar(36) not null references orgs(id),
 kind varchar(64) not null, created_at timestamp with time zone default current_timestamp not null
);
create index outbox_order on event_outbox(created_at,id);
create table notifications (
 id varchar(36) primary key, org varchar(36) not null references orgs(id),
 kind varchar(64) not null, created_at timestamp with time zone default current_timestamp not null
);
create index notifications_org on notifications(org,created_at);
