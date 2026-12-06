# Task 9: Grade Calculator
# Take marks and display the grade: 90-100 -> A, 75-89 -> B,
# 60-74 -> C, 40-59 -> D, Below 40 -> F.

marks = float(input("Enter your marks: "))

if marks >= 90 and marks <= 100:
    print("Grade: A")
elif marks >= 75:
    print("Grade: B")
elif marks >= 60:
    print("Grade: C")
elif marks >= 40:
    print("Grade: D")
else:
    print("Grade: F")
