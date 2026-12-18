import { RouterOSAPI } from 'node-routeros';

export interface RouterConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  rosVersion: 'v6' | 'v7' | string;
}

export interface SystemResource {
  version: string;
  boardName: string;
  cpuLoad: string;
  freeMemory: string;
  totalMemory: string;
  uptime: string;
}

export interface HotspotProfile {
  id: string;
  name: string;
  rateLimit?: string;
  sharedUsers?: string;
  sessionTimeout?: string;
}

export interface HotspotUser {
  id: string;
  name: string;
  password?: string;
  profile: string;
  uptime?: string;
  bytesIn?: string;
  bytesOut?: string;
  comment?: string;
  disabled?: string;
}

export interface ActiveUser {
  id: string;
  user: string;
  address: string;
  macAddress: string;
  uptime: string;
  bytesIn: string;
  bytesOut: string;
  server?: string;
}

export class MikroTikAdapter {
  private config: RouterConfig;

  constructor(config: RouterConfig) {
    this.config = config;
  }

  private async withConnection<T>(fn: (api: RouterOSAPI) => Promise<T>): Promise<T> {
    const api = new RouterOSAPI({
      host: this.config.host,
      port: this.config.port || 8728,
      user: this.config.username,
      password: this.config.password,
      timeout: 10,
      keepalive: false,
    });

    try {
      await api.connect();
      return await fn(api);
    } finally {
      try {
        await api.close();
      } catch {
        // Ignore close errors
      }
    }
  }

  async testConnection(): Promise<{ success: boolean; resource?: SystemResource; error?: string }> {
    try {
      const resource = await this.getSystemResource();
      return { success: true, resource };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown connection error';
      return { success: false, error: message };
    }
  }

  async getSystemResource(): Promise<SystemResource> {
    return this.withConnection(async (api) => {
      const res = await api.write('/system/resource/print');
      const item = res[0] || {};
      return {
        version: item.version || 'Unknown',
        boardName: item['board-name'] || 'MikroTik',
        cpuLoad: item['cpu-load'] ? `${item['cpu-load']}%` : '0%',
        freeMemory: item['free-memory'] || '0',
        totalMemory: item['total-memory'] || '0',
        uptime: item.uptime || '0s',
      };
    });
  }

  async getHotspotProfiles(): Promise<HotspotProfile[]> {
    return this.withConnection(async (api) => {
      const res = await api.write('/ip/hotspot/user/profile/print');
      return res.map((item: Record<string, string>) => ({
        id: item['.id'] || item.name,
        name: item.name,
        rateLimit: item['rate-limit'] || 'Unlimited',
        sharedUsers: item['shared-users'] || '1',
        sessionTimeout: item['session-timeout'] || 'None',
      }));
    });
  }

  async getHotspotUsers(): Promise<HotspotUser[]> {
    return this.withConnection(async (api) => {
      const res = await api.write('/ip/hotspot/user/print');
      return res.map((item: Record<string, string>) => ({
        id: item['.id'],
        name: item.name,
        password: item.password,
        profile: item.profile || 'default',
        uptime: item.uptime || '0s',
        bytesIn: item['bytes-in'] || '0',
        bytesOut: item['bytes-out'] || '0',
        comment: item.comment || '',
        disabled: item.disabled || 'false',
      }));
    });
  }

  async getActiveUsers(): Promise<ActiveUser[]> {
    return this.withConnection(async (api) => {
      const res = await api.write('/ip/hotspot/active/print');
      return res.map((item: Record<string, string>) => ({
        id: item['.id'],
        user: item.user,
        address: item.address,
        macAddress: item['mac-address'],
        uptime: item.uptime,
        bytesIn: item['bytes-in'] || '0',
        bytesOut: item['bytes-out'] || '0',
        server: item.server,
      }));
    });
  }

  async kickActiveUser(activeId: string): Promise<void> {
    await this.withConnection(async (api) => {
      await api.write('/ip/hotspot/active/remove', [`=.id=${activeId}`]);
    });
  }

  async createHotspotUsers(
    users: Array<{ name: string; password: string; profile: string; comment?: string }>
  ): Promise<void> {
    await this.withConnection(async (api) => {
      for (const u of users) {
        const params = [
          `=name=${u.name}`,
          `=password=${u.password}`,
          `=profile=${u.profile}`,
        ];
        if (u.comment) {
          params.push(`=comment=${u.comment}`);
        }
        await api.write('/ip/hotspot/user/add', params);
      }
    });
  }

  async removeHotspotUser(userId: string): Promise<void> {
    await this.withConnection(async (api) => {
      await api.write('/ip/hotspot/user/remove', [`=.id=${userId}`]);
    });
  }
}

export function generateRandomCode(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
