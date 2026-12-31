package com.propflow.api.service.llm;

import com.propflow.api.dto.ApiDtos.AIParseResultDto;
import com.propflow.api.entity.ParserMode;

import java.util.Map;

public interface AiParserPort {
    ParserMode activeMode();
    AIParseResultDto parse(String query, Map<String, Object> context);
}
