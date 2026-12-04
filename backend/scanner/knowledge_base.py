"""Knowledge base loader for DrMax SEO methodology."""
from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path
from typing import Optional


@dataclass
class KnowledgeRule:
    """A single SEO rule from the knowledge base."""
    id: str
    title: str
    category: str
    severity: str
    description: str
    recommendation: str
    source_file: str


class KnowledgeBase:
    """Loads and provides SEO rules from DrMax knowledge base."""

    def __init__(self, base_dir: Optional[str] = None) -> None:
        self.base_dir = Path(base_dir) if base_dir else Path(__file__).parent.parent.parent / "pdfs"
        self.rules: list[KnowledgeRule] = []
        self._load()

    def _load(self) -> None:
        """Load all markdown files from pdfs directory."""
        if not self.base_dir.exists():
            return

        for md_file in self.base_dir.glob("*.md"):
            self._parse_markdown(md_file)

    def _parse_markdown(self, file_path: Path) -> None:
        """Parse a markdown file and extract SEO rules."""
        try:
            content = file_path.read_text(encoding="utf-8")
        except Exception:
            return

        # Split into rules by ID pattern
        lines = content.splitlines()
        current_rule: dict = {}
        current_id = ""
        current_title = ""

        for line in lines:
            line = line.strip()

            # Extract rule IDs like "1.1.1", "2.3.1", etc.
            id_match = re.match(r'^(\d+\.\d+\.\d+)', line)
            if id_match:
                # Save previous rule if exists
                if current_rule and current_id:
                    self.rules.append(self._create_rule(current_id, current_rule, file_path.name))
                    current_rule = {}
                current_id = id_match.group(1)

            # Extract title after ID
            title_match = re.match(r'^\d+\.\d+\.\d+\s+(.+)', line)
            if title_match and current_id:
                current_title = title_match.group(1).strip()

            # Extract recommendations
            if "рекомендация" in line.lower() or "recommendation" in line.lower():
                current_rule["recommendation"] = line

            # Extract descriptions
            if "описание" in line.lower() or "description" in line.lower():
                current_rule["description"] = line

        # Save last rule
        if current_rule and current_id:
            self.rules.append(self._create_rule(current_id, current_rule, file_path.name))

    def _create_rule(self, rule_id: str, data: dict, source: str) -> KnowledgeRule:
        """Create a KnowledgeRule from parsed data."""
        title = data.get("title", f"Rule {rule_id}")
        description = data.get("description", "")
        recommendation = data.get("recommendation", "")

        category = self._categorize_id(rule_id)
        severity = self._determine_severity(rule_id, description)

        return KnowledgeRule(
            id=rule_id,
            title=title,
            category=category,
            severity=severity,
            description=description,
            recommendation=recommendation,
            source_file=source,
        )

    def _categorize_id(self, rule_id: str) -> str:
        """Categorize rule based on ID prefix."""
        prefix = rule_id.split(".")[0]
        categories = {
            "1": "technical",
            "2": "onpage",
            "3": "content",
            "4": "architecture",
        }
        return categories.get(prefix, "technical")

    def _determine_severity(self, rule_id: str, description: str) -> str:
        """Determine severity based on rule ID and description."""
        if rule_id.startswith("1.") or ".1" in rule_id:
            return "critical"
        elif rule_id.startswith("2.") or ".2" in rule_id:
            return "warning"
        return "info"

    def get_rule_by_id(self, rule_id: str) -> Optional[KnowledgeRule]:
        """Get a specific rule by ID."""
        for rule in self.rules:
            if rule.id == rule_id:
                return rule
        return None

    def get_rules_by_category(self, category: str) -> list[KnowledgeRule]:
        """Get all rules for a category."""
        return [r for r in self.rules if r.category == category]

    def get_recommendation(self, rule_id: str, fallback: str = "") -> str:
        """Get recommendation for a rule, fallback to provided value."""
        rule = self.get_rule_by_id(rule_id)
        if rule and rule.recommendation:
            return rule.recommendation
        return fallback

    def get_all_categories(self) -> list[str]:
        """Get all available categories."""
        return list(set(r.category for r in self.rules))

    def __len__(self) -> int:
        return len(self.rules)

    def __bool__(self) -> bool:
        return len(self.rules) > 0
