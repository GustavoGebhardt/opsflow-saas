package com.opsflow.files;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileService fileService;

    public FileController(FileService fileService) {
        this.fileService = fileService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public FileService.FileView upload(
            @RequestPart("file") MultipartFile file,
            @RequestParam(defaultValue = "misc") String folder
    ) {
        return fileService.upload(file, folder);
    }

    @GetMapping
    public ResponseEntity<byte[]> download(@RequestParam String key) {
        FileStorage.StoredObject object = fileService.download(key);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, object.contentType())
                .body(object.content());
    }
}
