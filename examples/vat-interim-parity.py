"""Public demo: no filing or liability calculation."""
def compare_national(scheduled: int, provisional: int | None) -> tuple[int, int] | None:
    """Confirmed amounts for a case with one interim filing per year, in yen."""
    if type(scheduled) is not int or not 0 <= scheduled <= 10**9:
        return None
    if type(provisional) is not int or not -(10**9) <= provisional <= 10**9:
        return None
    payment = max(0, provisional)
    return payment, scheduled - payment

if __name__ == "__main__":
    assert compare_national(300_000, None) is None
    assert compare_national(300_000, 0) == (0, 300_000)
    assert compare_national(300_000, -12_000) == (0, 300_000)
    assert compare_national(300_000, 400_000) == (400_000, -100_000)
    assert compare_national(0, 0) == (0, 0)
    print("OK: blank, zero, negative and positive examples")
