package me.terradecile;


import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@org.springframework.context.annotation.Profile("!cluster | ai")
@RestController
@RequestMapping("/api")
class AssistantApi {

  final Access access;
  final Assistant assistant;

  AssistantApi(Access access, Assistant assistant) {
    this.access = access;
    this.assistant = assistant;
  }

  record Question(@NotBlank @Size(max = 500) String message) {}

  @PostMapping("/assistant")
  Map<String, String> ask(@Valid @RequestBody Question q, Principal p) {
    access.active(p);
    return Map.of("intent", assistant.classify(q.message));
  }
}
