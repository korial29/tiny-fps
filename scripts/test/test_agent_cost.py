import importlib.util
import os
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("agent_cost", os.path.join(HERE, "..", "agent-cost.py"))
agent_cost = importlib.util.module_from_spec(spec)
spec.loader.exec_module(agent_cost)


class AgentCost(unittest.TestCase):
    def test_sample_totals(self):
        rows = agent_cost.report(os.path.join(HERE, "sample", "SESSION"))
        self.assertEqual(len(rows), 1)
        r = rows[0]
        self.assertEqual(r["type"], "sculptor")
        self.assertEqual(r["model"], "claude-opus-5-5")
        # a streamed message id counts once, with its last usage
        self.assertEqual(r["input"], 1502 + 2003 + 3001)
        self.assertEqual(r["output"], 150 + 200 + 50)
        self.assertEqual(r["calls"], 2)
        self.assertAlmostEqual(r["wall"], 70.0)
        self.assertAlmostEqual(r["model_time"], 30.0)
        self.assertAlmostEqual(r["tool_time"], 39.5)

    def test_cli_prints_a_row(self):
        text = agent_cost.fmt(agent_cost.report(os.path.join(HERE, "sample", "SESSION")))
        self.assertIn("sculptor", text)


if __name__ == "__main__":
    unittest.main()
