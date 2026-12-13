CREATE SEQUENCE IF NOT EXISTS emp_seq;
CREATE TABLE IF NOT EXISTS employees(id text PRIMARY KEY,name text NOT NULL,title text,role text CHECK(role IN('worker','admin','hr')),hash text NOT NULL,must_change boolean DEFAULT true,active boolean DEFAULT true,version int DEFAULT 1,fails int DEFAULT 0,locked_until timestamptz);
CREATE TABLE IF NOT EXISTS products(id text PRIMARY KEY,sku text UNIQUE,name text,category text,price int,stock int CHECK(stock>=0),capacity int,zone text,image text,lead int DEFAULT 7);
CREATE TABLE IF NOT EXISTS stock_movements(id serial PRIMARY KEY,pid text REFERENCES products,kind text,reason text,qty int,stock int,who text,at timestamptz DEFAULT now(),sample boolean DEFAULT false);
CREATE TABLE IF NOT EXISTS hr_audit_log(id serial PRIMARY KEY,hr text,employee text,action text,at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS notifications(id serial PRIMARY KEY,message text,key text UNIQUE,at timestamptz DEFAULT now());
