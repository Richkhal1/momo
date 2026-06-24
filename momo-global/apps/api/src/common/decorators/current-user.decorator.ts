import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import { JwtPayload } from '../../modules/auth/interfaces/jwt-payload.interface'

export const CurrentUser = createParamDecorator<keyof JwtPayload | undefined, ExecutionContext>(
  (data: keyof JwtPayload | undefined, ctx: ExecutionContext): any => {
    const request = ctx.switchToHttp().getRequest()
    const user = request.user as JwtPayload | undefined

    if (!user) return null
    return data ? user[data] : user
  },
)
