import { Body, Controller, Delete, Get, Patch, Query } from '@nestjs/common';
import { UsersService } from './users.service';

import { type AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UpdateUserDto } from './dtos/updateUser.dto';
import { SearchUsersDto } from './dtos/search-users.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { RequireAppRole } from '../access-control/app-permissions/requireAppRole.decorator';
import { AppRole } from './entities/user.entity';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequireAppRole(AppRole.ADMIN)
  getAll(@Query() q: PaginationDto) {
    return this.usersService.findAll(q);
  }

  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getProfile(user.id);
  }
  @Patch('me')
  upadteMe(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateUserDto) {
    return this.usersService.updateProfile(user.id, dto);
  }
  @Delete('me')
  deleteMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.deleteProfile(user.id);
  }

  // GET /users/lookup?ids=<uuid>,<uuid> — public profile fields only
  @Get('lookup')
  lookup(@Query('ids') ids: string) {
    return this.usersService.lookupPublic((ids ?? '').split(',').slice(0, 50));
  }

  // GET /users/search?q=alice
  @Get('search')
  searchUsers(
    @Query() query: SearchUsersDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.usersService.searchByUsername(query.q, user.id);
  }
}
