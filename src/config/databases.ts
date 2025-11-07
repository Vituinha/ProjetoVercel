export interface DatabaseConfig {
  server: string;
  port: number;
  database: string;
  user: string;
  password: string;
  connectionTimeout?: number;
  requestTimeout?: number;
}

export const databaseConfigs: { [key: string]: DatabaseConfig } = {
  log: {
    server: 'jboss.ddns.me',
    port: 5023,
    database: 'JLogs',
    user: 'jboss.logs',
    password: 'T9v@qL2#eX',
    connectionTimeout: 30000,
    requestTimeout: 30000
  },  
  shark: {
    server: 'sharkpro.no-ip.biz',
    port: 5022,
    database: 'JM2Online87_OLD',
    user: 'jboss.consulta.11',
    password: 'R7K2M9QX',
    connectionTimeout: 30000,
    requestTimeout: 30000
  },
  terrafirma: {
    server: 'jboss.ddns.me',
    port: 5023,
    database: 'JM2Online59_OLD',
    user: 'jboss.consulta.11',
    password: 'R7K2M9QX',
    connectionTimeout: 30000,
    requestTimeout: 30000
  },
  // rte: {
  //   server: 'jboss.ddns.me',
  //   port: 5023,
  //   database: 'JM2Online91_OLD',
  //   user: '',
  //   password: '',
  //   connectionTimeout: 30000,
  //   requestTimeout: 30000
  // },
  // cms: {
  //   server: 'jboss.ddns.me',
  //   port: 5023,
  //   database: 'JM2Online110_OLD',
  //   user: '',
  //   password: '',
  //   connectionTimeout: 30000,
  //   requestTimeout: 30000
  // },
  // encopel: {
  //   server: 'encopelx.no-ip.biz',
  //   port: 5025,
  //   database: 'JM2Online_OLD',
  //   user: '',
  //   password: '',
  //   connectionTimeout: 30000,
  //   requestTimeout: 30000
  // }
};