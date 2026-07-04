import {
  Controller, Post, UseInterceptors, UploadedFile, UseGuards, BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiTags, ApiBearerAuth, ApiConsumes } from "@nestjs/swagger";
import { UploadsService } from "./uploads.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";

@ApiTags("Uploads")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("uploads")
export class UploadsController {
  constructor(private readonly service: UploadsService) {}

  @Post("file")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file"))
  uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException("No file provided");
    return { url: this.service.getFileUrl(file.filename), filename: file.filename };
  }
}
