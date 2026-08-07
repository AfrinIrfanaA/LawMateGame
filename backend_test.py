#!/usr/bin/env python3
"""
Backend API Test Suite for Lawmate
Tests all API endpoints with generous timeouts for LLM calls (up to 90s)
"""

import requests
import json
import time
from typing import Dict, Any, Optional

# Base URL from .env
BASE_URL = "https://verdict-story.preview.emergentagent.com/api"

# Test results tracking
test_results = {
    "passed": [],
    "failed": [],
    "warnings": []
}

def log_test(test_name: str, passed: bool, message: str, details: Optional[Dict] = None):
    """Log test result"""
    result = {
        "test": test_name,
        "message": message,
        "details": details or {}
    }
    if passed:
        test_results["passed"].append(result)
        print(f"✅ PASS: {test_name}")
        print(f"   {message}")
    else:
        test_results["failed"].append(result)
        print(f"❌ FAIL: {test_name}")
        print(f"   {message}")
    if details:
        print(f"   Details: {json.dumps(details, indent=2)}")
    print()

def log_warning(test_name: str, message: str):
    """Log warning"""
    test_results["warnings"].append({"test": test_name, "message": message})
    print(f"⚠️  WARNING: {test_name}")
    print(f"   {message}\n")

# ============================================================================
# TEST 1: GET /api/catalog
# ============================================================================
def test_catalog():
    """Test GET /api/catalog - should return 200 with roles array"""
    print("=" * 80)
    print("TEST 1: GET /api/catalog")
    print("=" * 80)
    
    try:
        start_time = time.time()
        response = requests.get(f"{BASE_URL}/catalog", timeout=30)
        latency = time.time() - start_time
        
        print(f"Response Status: {response.status_code}")
        print(f"Latency: {latency:.2f}s")
        
        if response.status_code != 200:
            log_test("GET /api/catalog - status code", False, 
                    f"Expected 200, got {response.status_code}", 
                    {"response": response.text[:500]})
            return None
        
        log_test("GET /api/catalog - status code", True, "Returned 200 OK")
        
        data = response.json()
        
        # Validate response structure
        if "roles" not in data:
            log_test("GET /api/catalog - response structure", False, 
                    "Missing 'roles' key in response", {"data": data})
            return None
        
        log_test("GET /api/catalog - response structure", True, 
                "Response contains 'roles' key")
        
        roles = data["roles"]
        
        # Check roles count
        if len(roles) != 6:
            log_test("GET /api/catalog - roles count", False, 
                    f"Expected 6 roles, got {len(roles)}", {"roles_count": len(roles)})
        else:
            log_test("GET /api/catalog - roles count", True, 
                    f"Catalog contains 6 roles")
        
        # Check each role has episodes
        all_have_episodes = True
        for role in roles:
            if "episodes" not in role or not isinstance(role["episodes"], list):
                all_have_episodes = False
                log_test(f"GET /api/catalog - role '{role.get('id', 'unknown')}' episodes", 
                        False, "Role missing episodes array")
        
        if all_have_episodes:
            log_test("GET /api/catalog - all roles have episodes", True, 
                    "All roles contain episodes array")
        
        # Check for 'student' role with 'student-missing-phone' episode
        student_role = next((r for r in roles if r.get("id") == "student"), None)
        if not student_role:
            log_test("GET /api/catalog - student role exists", False, 
                    "Student role not found in catalog")
            return None
        
        log_test("GET /api/catalog - student role exists", True, 
                "Student role found in catalog")
        
        student_episodes = student_role.get("episodes", [])
        missing_phone_ep = next((e for e in student_episodes if e.get("id") == "student-missing-phone"), None)
        
        if not missing_phone_ep:
            log_test("GET /api/catalog - student-missing-phone episode", False, 
                    "Episode 'student-missing-phone' not found in student role")
            return None
        
        log_test("GET /api/catalog - student-missing-phone episode", True, 
                "Episode 'student-missing-phone' found in student role")
        
        return data
        
    except requests.exceptions.Timeout:
        log_test("GET /api/catalog - timeout", False, "Request timed out after 30s")
        return None
    except Exception as e:
        log_test("GET /api/catalog - exception", False, f"Exception: {str(e)}")
        return None

# ============================================================================
# TEST 2: POST /api/game/start
# ============================================================================
def test_game_start():
    """Test POST /api/game/start - begin an episode"""
    print("=" * 80)
    print("TEST 2: POST /api/game/start")
    print("=" * 80)
    
    try:
        payload = {
            "name": "Aarav",
            "roleId": "student",
            "episodeId": "student-missing-phone"
        }
        
        print(f"Request payload: {json.dumps(payload, indent=2)}")
        
        start_time = time.time()
        response = requests.post(f"{BASE_URL}/game/start", json=payload, timeout=90)
        latency = time.time() - start_time
        
        print(f"Response Status: {response.status_code}")
        print(f"Latency: {latency:.2f}s (LLM call)")
        
        if response.status_code != 200:
            log_test("POST /api/game/start - status code", False, 
                    f"Expected 200, got {response.status_code}", 
                    {"response": response.text[:500]})
            return None
        
        log_test("POST /api/game/start - status code", True, 
                f"Returned 200 OK (latency: {latency:.2f}s)")
        
        data = response.json()
        
        # Validate sessionId
        session_id = data.get("sessionId")
        if not session_id or not isinstance(session_id, str) or len(session_id) == 0:
            log_test("POST /api/game/start - sessionId", False, 
                    "sessionId is missing or not a non-empty string", 
                    {"sessionId": session_id})
            return None
        
        log_test("POST /api/game/start - sessionId", True, 
                f"sessionId is a non-empty string (UUID): {session_id[:8]}...")
        
        # Validate turn object
        turn = data.get("turn")
        if not turn or not isinstance(turn, dict):
            log_test("POST /api/game/start - turn object", False, 
                    "turn is missing or not an object", {"turn": turn})
            return None
        
        log_test("POST /api/game/start - turn object", True, "turn object present")
        
        # Validate turn.outcome === null (first scene)
        if turn.get("outcome") is not None:
            log_test("POST /api/game/start - turn.outcome null", False, 
                    "turn.outcome should be null on first scene", 
                    {"outcome": turn.get("outcome")})
        else:
            log_test("POST /api/game/start - turn.outcome null", True, 
                    "turn.outcome is null (first scene)")
        
        # Validate turn.scene
        scene = turn.get("scene")
        if not scene or not isinstance(scene, dict):
            log_test("POST /api/game/start - turn.scene object", False, 
                    "turn.scene is missing or not an object", {"scene": scene})
            return None
        
        log_test("POST /api/game/start - turn.scene object", True, 
                "turn.scene is an object")
        
        # Validate scene.narrative
        narrative = scene.get("narrative")
        if not narrative or not isinstance(narrative, str) or len(narrative) == 0:
            log_test("POST /api/game/start - scene.narrative", False, 
                    "scene.narrative is missing or not a non-empty string", 
                    {"narrative": narrative})
        else:
            log_test("POST /api/game/start - scene.narrative", True, 
                    f"scene.narrative is a non-empty string ({len(narrative)} chars)")
        
        # Validate scene.choices
        choices = scene.get("choices")
        if not choices or not isinstance(choices, list):
            log_test("POST /api/game/start - scene.choices array", False, 
                    "scene.choices is missing or not an array", {"choices": choices})
            return None
        
        if len(choices) < 2 or len(choices) > 4:
            log_test("POST /api/game/start - scene.choices length", False, 
                    f"scene.choices should have 2-4 items, got {len(choices)}", 
                    {"choices_count": len(choices)})
        else:
            log_test("POST /api/game/start - scene.choices length", True, 
                    f"scene.choices has {len(choices)} choices (2-4 expected)")
        
        # Validate each choice has id and text
        all_choices_valid = True
        first_choice_text = None
        for i, choice in enumerate(choices):
            if not isinstance(choice, dict) or "id" not in choice or "text" not in choice:
                all_choices_valid = False
                log_test(f"POST /api/game/start - choice[{i}] structure", False, 
                        "Choice missing 'id' or 'text'", {"choice": choice})
            elif i == 0:
                first_choice_text = choice["text"]
        
        if all_choices_valid:
            log_test("POST /api/game/start - all choices valid", True, 
                    "All choices have 'id' and 'text'")
        
        # Validate turn.episodeComplete
        if turn.get("episodeComplete") is not False:
            log_test("POST /api/game/start - turn.episodeComplete", False, 
                    "turn.episodeComplete should be false on first scene", 
                    {"episodeComplete": turn.get("episodeComplete")})
        else:
            log_test("POST /api/game/start - turn.episodeComplete", True, 
                    "turn.episodeComplete is false")
        
        # Validate stats
        stats = data.get("stats")
        if not stats or not isinstance(stats, dict):
            log_test("POST /api/game/start - stats object", False, 
                    "stats is missing or not an object", {"stats": stats})
        else:
            if "xp" not in stats or not isinstance(stats["xp"], (int, float)):
                log_test("POST /api/game/start - stats.xp", False, 
                        "stats.xp is missing or not a number", {"stats": stats})
            else:
                log_test("POST /api/game/start - stats.xp", True, 
                        f"stats.xp is a number: {stats['xp']}")
            
            if "insight" not in stats or not isinstance(stats["insight"], (int, float)):
                log_test("POST /api/game/start - stats.insight", False, 
                        "stats.insight is missing or not a number", {"stats": stats})
            else:
                log_test("POST /api/game/start - stats.insight", True, 
                        f"stats.insight is a number: {stats['insight']}")
        
        # Validate lawCards
        law_cards = data.get("lawCards")
        if not isinstance(law_cards, list):
            log_test("POST /api/game/start - lawCards array", False, 
                    "lawCards is not an array", {"lawCards": law_cards})
        else:
            log_test("POST /api/game/start - lawCards array", True, 
                    f"lawCards is an array (length: {len(law_cards)})")
        
        return {
            "sessionId": session_id,
            "firstChoiceText": first_choice_text,
            "stats": stats,
            "lawCards": law_cards
        }
        
    except requests.exceptions.Timeout:
        log_test("POST /api/game/start - timeout", False, 
                "Request timed out after 90s (LLM call took too long)")
        return None
    except Exception as e:
        log_test("POST /api/game/start - exception", False, f"Exception: {str(e)}")
        return None

# ============================================================================
# TEST 3: POST /api/game/choice (first choice)
# ============================================================================
def test_game_choice_first(session_id: str, choice_text: str, prev_stats: Dict):
    """Test POST /api/game/choice - make first choice"""
    print("=" * 80)
    print("TEST 3: POST /api/game/choice (first choice)")
    print("=" * 80)
    
    try:
        payload = {
            "sessionId": session_id,
            "choiceText": choice_text
        }
        
        print(f"Request payload: {json.dumps(payload, indent=2)}")
        
        start_time = time.time()
        response = requests.post(f"{BASE_URL}/game/choice", json=payload, timeout=90)
        latency = time.time() - start_time
        
        print(f"Response Status: {response.status_code}")
        print(f"Latency: {latency:.2f}s (LLM call)")
        
        if response.status_code != 200:
            log_test("POST /api/game/choice (1st) - status code", False, 
                    f"Expected 200, got {response.status_code}", 
                    {"response": response.text[:500]})
            return None
        
        log_test("POST /api/game/choice (1st) - status code", True, 
                f"Returned 200 OK (latency: {latency:.2f}s)")
        
        data = response.json()
        
        # Validate sessionId
        if data.get("sessionId") != session_id:
            log_test("POST /api/game/choice (1st) - sessionId", False, 
                    "sessionId mismatch", 
                    {"expected": session_id, "got": data.get("sessionId")})
        else:
            log_test("POST /api/game/choice (1st) - sessionId", True, 
                    "sessionId matches")
        
        # Validate turn object
        turn = data.get("turn")
        if not turn or not isinstance(turn, dict):
            log_test("POST /api/game/choice (1st) - turn object", False, 
                    "turn is missing or not an object", {"turn": turn})
            return None
        
        log_test("POST /api/game/choice (1st) - turn object", True, "turn object present")
        
        # Validate turn.outcome is NOT null
        outcome = turn.get("outcome")
        if outcome is None:
            log_test("POST /api/game/choice (1st) - turn.outcome NOT null", False, 
                    "turn.outcome should be populated after a choice", 
                    {"outcome": outcome})
            return None
        
        log_test("POST /api/game/choice (1st) - turn.outcome NOT null", True, 
                "turn.outcome is populated")
        
        # Validate outcome structure
        if not isinstance(outcome, dict):
            log_test("POST /api/game/choice (1st) - outcome is object", False, 
                    "outcome is not an object", {"outcome": outcome})
            return None
        
        # Validate outcome.resultText
        result_text = outcome.get("resultText")
        if not result_text or not isinstance(result_text, str):
            log_test("POST /api/game/choice (1st) - outcome.resultText", False, 
                    "outcome.resultText is missing or not a string", 
                    {"resultText": result_text})
        else:
            log_test("POST /api/game/choice (1st) - outcome.resultText", True, 
                    f"outcome.resultText is a string ({len(result_text)} chars)")
        
        # Validate outcome.verdict
        verdict = outcome.get("verdict")
        valid_verdicts = ["good", "warning", "bad"]
        if verdict not in valid_verdicts:
            log_test("POST /api/game/choice (1st) - outcome.verdict", False, 
                    f"outcome.verdict should be one of {valid_verdicts}, got '{verdict}'", 
                    {"verdict": verdict})
        else:
            log_test("POST /api/game/choice (1st) - outcome.verdict", True, 
                    f"outcome.verdict is '{verdict}'")
        
        # Validate outcome.xp
        outcome_xp = outcome.get("xp")
        if not isinstance(outcome_xp, (int, float)):
            log_test("POST /api/game/choice (1st) - outcome.xp", False, 
                    "outcome.xp is not a number", {"xp": outcome_xp})
        else:
            log_test("POST /api/game/choice (1st) - outcome.xp", True, 
                    f"outcome.xp is a number: {outcome_xp}")
        
        # Validate outcome.insight
        outcome_insight = outcome.get("insight")
        if not isinstance(outcome_insight, (int, float)):
            log_test("POST /api/game/choice (1st) - outcome.insight", False, 
                    "outcome.insight is not a number", {"insight": outcome_insight})
        else:
            log_test("POST /api/game/choice (1st) - outcome.insight", True, 
                    f"outcome.insight is a number: {outcome_insight}")
        
        # Validate outcome.legalInsights
        legal_insights = outcome.get("legalInsights")
        if not isinstance(legal_insights, list):
            log_test("POST /api/game/choice (1st) - outcome.legalInsights", False, 
                    "outcome.legalInsights is not an array", 
                    {"legalInsights": legal_insights})
        else:
            log_test("POST /api/game/choice (1st) - outcome.legalInsights", True, 
                    f"outcome.legalInsights is an array (length: {len(legal_insights)})")
            
            # Validate each legalInsight has required fields
            if len(legal_insights) > 0:
                for i, insight in enumerate(legal_insights):
                    required_fields = ["act", "section", "title", "explanation"]
                    missing = [f for f in required_fields if f not in insight]
                    if missing:
                        log_test(f"POST /api/game/choice (1st) - legalInsights[{i}]", False, 
                                f"Missing fields: {missing}", {"insight": insight})
                    else:
                        log_test(f"POST /api/game/choice (1st) - legalInsights[{i}]", True, 
                                "Has all required fields (act/section/title/explanation)")
        
        # Validate stats accumulation
        stats = data.get("stats")
        if not stats or not isinstance(stats, dict):
            log_test("POST /api/game/choice (1st) - stats object", False, 
                    "stats is missing or not an object", {"stats": stats})
        else:
            current_xp = stats.get("xp", 0)
            current_insight = stats.get("insight", 0)
            prev_xp = prev_stats.get("xp", 0)
            prev_insight = prev_stats.get("insight", 0)
            
            if current_xp < prev_xp:
                log_test("POST /api/game/choice (1st) - stats.xp accumulation", False, 
                        f"stats.xp decreased: {prev_xp} -> {current_xp}", 
                        {"prev": prev_xp, "current": current_xp})
            else:
                log_test("POST /api/game/choice (1st) - stats.xp accumulation", True, 
                        f"stats.xp accumulated: {prev_xp} -> {current_xp}")
            
            if current_insight < prev_insight:
                log_test("POST /api/game/choice (1st) - stats.insight accumulation", False, 
                        f"stats.insight decreased: {prev_insight} -> {current_insight}", 
                        {"prev": prev_insight, "current": current_insight})
            else:
                log_test("POST /api/game/choice (1st) - stats.insight accumulation", True, 
                        f"stats.insight accumulated: {prev_insight} -> {current_insight}")
        
        # Check if episode continues or completes
        completed = data.get("completed")
        scene = turn.get("scene")
        debrief = turn.get("debrief")
        
        if completed:
            log_test("POST /api/game/choice (1st) - episode status", True, 
                    "Episode completed (completed=true)")
            if not debrief:
                log_test("POST /api/game/choice (1st) - debrief present", False, 
                        "completed=true but debrief is missing", {"debrief": debrief})
            else:
                log_test("POST /api/game/choice (1st) - debrief present", True, 
                        "debrief is populated")
        else:
            log_test("POST /api/game/choice (1st) - episode status", True, 
                    "Episode continues (completed=false)")
            if not scene:
                log_test("POST /api/game/choice (1st) - scene present", False, 
                        "completed=false but scene is missing", {"scene": scene})
            else:
                log_test("POST /api/game/choice (1st) - scene present", True, 
                        "New scene is populated")
        
        # Get next choice text if available
        next_choice_text = None
        if scene and isinstance(scene, dict):
            choices = scene.get("choices", [])
            if len(choices) > 0 and isinstance(choices[0], dict):
                next_choice_text = choices[0].get("text")
        
        return {
            "sessionId": session_id,
            "completed": completed,
            "nextChoiceText": next_choice_text,
            "stats": stats,
            "lawCards": data.get("lawCards", [])
        }
        
    except requests.exceptions.Timeout:
        log_test("POST /api/game/choice (1st) - timeout", False, 
                "Request timed out after 90s (LLM call took too long)")
        return None
    except Exception as e:
        log_test("POST /api/game/choice (1st) - exception", False, f"Exception: {str(e)}")
        return None

# ============================================================================
# TEST 4: POST /api/game/choice (second choice)
# ============================================================================
def test_game_choice_second(session_id: str, choice_text: str, prev_stats: Dict, prev_law_cards: list):
    """Test POST /api/game/choice - make second choice"""
    print("=" * 80)
    print("TEST 4: POST /api/game/choice (second choice)")
    print("=" * 80)
    
    if not choice_text:
        log_warning("POST /api/game/choice (2nd)", 
                   "Skipping second choice test - episode already completed or no choice available")
        return None
    
    try:
        payload = {
            "sessionId": session_id,
            "choiceText": choice_text
        }
        
        print(f"Request payload: {json.dumps(payload, indent=2)}")
        
        start_time = time.time()
        response = requests.post(f"{BASE_URL}/game/choice", json=payload, timeout=90)
        latency = time.time() - start_time
        
        print(f"Response Status: {response.status_code}")
        print(f"Latency: {latency:.2f}s (LLM call)")
        
        if response.status_code != 200:
            log_test("POST /api/game/choice (2nd) - status code", False, 
                    f"Expected 200, got {response.status_code}", 
                    {"response": response.text[:500]})
            return None
        
        log_test("POST /api/game/choice (2nd) - status code", True, 
                f"Returned 200 OK (latency: {latency:.2f}s)")
        
        data = response.json()
        
        # Validate turn.outcome is populated
        turn = data.get("turn", {})
        outcome = turn.get("outcome")
        if outcome is None:
            log_test("POST /api/game/choice (2nd) - turn.outcome populated", False, 
                    "turn.outcome should be populated", {"outcome": outcome})
        else:
            log_test("POST /api/game/choice (2nd) - turn.outcome populated", True, 
                    "turn.outcome is populated")
        
        # Validate stats continuity
        stats = data.get("stats", {})
        current_xp = stats.get("xp", 0)
        current_insight = stats.get("insight", 0)
        prev_xp = prev_stats.get("xp", 0)
        prev_insight = prev_stats.get("insight", 0)
        
        if current_xp < prev_xp:
            log_test("POST /api/game/choice (2nd) - stats.xp continuity", False, 
                    f"stats.xp decreased: {prev_xp} -> {current_xp}")
        else:
            log_test("POST /api/game/choice (2nd) - stats.xp continuity", True, 
                    f"stats.xp continues to accumulate: {prev_xp} -> {current_xp}")
        
        if current_insight < prev_insight:
            log_test("POST /api/game/choice (2nd) - stats.insight continuity", False, 
                    f"stats.insight decreased: {prev_insight} -> {current_insight}")
        else:
            log_test("POST /api/game/choice (2nd) - stats.insight continuity", True, 
                    f"stats.insight continues to accumulate: {prev_insight} -> {current_insight}")
        
        # Validate lawCards deduplication
        law_cards = data.get("lawCards", [])
        
        # Check for duplicates in current lawCards
        seen = set()
        has_duplicates = False
        for card in law_cards:
            key = f"{card.get('act')}-{card.get('section')}"
            if key in seen:
                has_duplicates = True
                log_test("POST /api/game/choice (2nd) - lawCards deduplication", False, 
                        f"Duplicate lawCard found: {key}", {"lawCards": law_cards})
                break
            seen.add(key)
        
        if not has_duplicates:
            log_test("POST /api/game/choice (2nd) - lawCards deduplication", True, 
                    f"No duplicate lawCards (total: {len(law_cards)})")
        
        return {
            "sessionId": session_id,
            "completed": data.get("completed"),
            "stats": stats,
            "lawCards": law_cards
        }
        
    except requests.exceptions.Timeout:
        log_test("POST /api/game/choice (2nd) - timeout", False, 
                "Request timed out after 90s (LLM call took too long)")
        return None
    except Exception as e:
        log_test("POST /api/game/choice (2nd) - exception", False, f"Exception: {str(e)}")
        return None

# ============================================================================
# TEST 5: GET /api/game/session/:id
# ============================================================================
def test_game_session(session_id: str):
    """Test GET /api/game/session/:id - resume a session"""
    print("=" * 80)
    print("TEST 5: GET /api/game/session/:id")
    print("=" * 80)
    
    try:
        start_time = time.time()
        response = requests.get(f"{BASE_URL}/game/session/{session_id}", timeout=30)
        latency = time.time() - start_time
        
        print(f"Response Status: {response.status_code}")
        print(f"Latency: {latency:.2f}s")
        
        if response.status_code != 200:
            log_test("GET /api/game/session/:id - status code", False, 
                    f"Expected 200, got {response.status_code}", 
                    {"response": response.text[:500]})
            return None
        
        log_test("GET /api/game/session/:id - status code", True, "Returned 200 OK")
        
        data = response.json()
        
        # Validate no _id field
        if "_id" in data:
            log_test("GET /api/game/session/:id - no _id field", False, 
                    "Response should not contain _id field", {"_id": data["_id"]})
        else:
            log_test("GET /api/game/session/:id - no _id field", True, 
                    "Response does not contain _id field")
        
        # Validate no messages array
        if "messages" in data:
            log_test("GET /api/game/session/:id - no messages array", False, 
                    "Response should not contain messages array")
        else:
            log_test("GET /api/game/session/:id - no messages array", True, 
                    "Response does not contain messages array")
        
        # Validate turn object present
        turn = data.get("turn")
        if not turn or not isinstance(turn, dict):
            log_test("GET /api/game/session/:id - turn object", False, 
                    "turn is missing or not an object", {"turn": turn})
        else:
            log_test("GET /api/game/session/:id - turn object", True, 
                    "turn object present (last assistant turn)")
        
        # Validate playerName
        player_name = data.get("playerName")
        if player_name != "Aarav":
            log_test("GET /api/game/session/:id - playerName", False, 
                    f"Expected playerName 'Aarav', got '{player_name}'", 
                    {"playerName": player_name})
        else:
            log_test("GET /api/game/session/:id - playerName", True, 
                    "playerName is 'Aarav'")
        
        return data
        
    except requests.exceptions.Timeout:
        log_test("GET /api/game/session/:id - timeout", False, 
                "Request timed out after 30s")
        return None
    except Exception as e:
        log_test("GET /api/game/session/:id - exception", False, f"Exception: {str(e)}")
        return None

# ============================================================================
# TEST 6: Error cases
# ============================================================================
def test_error_cases():
    """Test error handling"""
    print("=" * 80)
    print("TEST 6: Error cases")
    print("=" * 80)
    
    # Test 6a: POST /api/game/start with missing episodeId
    try:
        payload = {"name": "TestUser"}
        response = requests.post(f"{BASE_URL}/game/start", json=payload, timeout=30)
        
        if response.status_code != 400:
            log_test("Error case - missing episodeId", False, 
                    f"Expected 400, got {response.status_code}", 
                    {"response": response.text[:500]})
        else:
            log_test("Error case - missing episodeId", True, 
                    "Returned 400 Bad Request for missing episodeId")
    except Exception as e:
        log_test("Error case - missing episodeId", False, f"Exception: {str(e)}")
    
    # Test 6b: POST /api/game/choice with non-existent sessionId
    try:
        payload = {
            "sessionId": "non-existent-session-id-12345",
            "choiceText": "Some choice"
        }
        response = requests.post(f"{BASE_URL}/game/choice", json=payload, timeout=30)
        
        if response.status_code != 404:
            log_test("Error case - non-existent sessionId", False, 
                    f"Expected 404, got {response.status_code}", 
                    {"response": response.text[:500]})
        else:
            log_test("Error case - non-existent sessionId", True, 
                    "Returned 404 Not Found for non-existent sessionId")
    except Exception as e:
        log_test("Error case - non-existent sessionId", False, f"Exception: {str(e)}")

# ============================================================================
# Main test execution
# ============================================================================
def main():
    print("\n" + "=" * 80)
    print("LAWMATE BACKEND API TEST SUITE")
    print("=" * 80)
    print(f"Base URL: {BASE_URL}")
    print(f"Note: LLM calls can take 10-45 seconds, using 90s timeout")
    print("=" * 80 + "\n")
    
    # Test 1: GET /api/catalog
    catalog_result = test_catalog()
    
    # Test 2: POST /api/game/start
    start_result = test_game_start()
    
    if not start_result:
        print("\n⚠️  Cannot proceed with choice tests - game start failed\n")
    else:
        session_id = start_result["sessionId"]
        first_choice_text = start_result["firstChoiceText"]
        prev_stats = start_result["stats"]
        prev_law_cards = start_result["lawCards"]
        
        # Test 3: POST /api/game/choice (first)
        choice1_result = test_game_choice_first(session_id, first_choice_text, prev_stats)
        
        if choice1_result and not choice1_result["completed"]:
            # Test 4: POST /api/game/choice (second)
            next_choice_text = choice1_result["nextChoiceText"]
            test_game_choice_second(
                session_id, 
                next_choice_text, 
                choice1_result["stats"],
                choice1_result["lawCards"]
            )
        
        # Test 5: GET /api/game/session/:id
        test_game_session(session_id)
    
    # Test 6: Error cases
    test_error_cases()
    
    # Print summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    print(f"✅ Passed: {len(test_results['passed'])}")
    print(f"❌ Failed: {len(test_results['failed'])}")
    print(f"⚠️  Warnings: {len(test_results['warnings'])}")
    print("=" * 80)
    
    if test_results['failed']:
        print("\nFAILED TESTS:")
        for result in test_results['failed']:
            print(f"  ❌ {result['test']}: {result['message']}")
    
    if test_results['warnings']:
        print("\nWARNINGS:")
        for result in test_results['warnings']:
            print(f"  ⚠️  {result['test']}: {result['message']}")
    
    print("\n" + "=" * 80 + "\n")
    
    # Return exit code
    return 0 if len(test_results['failed']) == 0 else 1

if __name__ == "__main__":
    exit(main())
