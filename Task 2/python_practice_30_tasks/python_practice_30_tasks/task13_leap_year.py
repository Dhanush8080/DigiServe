# Task 13: Leap Year
# Take a year and check whether it is a leap year using logical operators.

year = int(input("Enter a year: "))

is_leap = (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)

if is_leap:
    print(year, "is a Leap Year")
else:
    print(year, "is not a Leap Year")
