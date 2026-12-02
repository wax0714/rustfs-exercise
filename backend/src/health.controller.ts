import { Controller, Get } from "@nestjs/common";

@Controller("health")
export class HealthController {
  private readonly serverName = process.env.SERVER_NAME || "Server";

  @Get()
  getHealth() {
    return { status: "ok", server: this.serverName };
  }
}
