# Task 15: Student Result
# Take marks of three subjects. The student passes only if all three
# subjects are >= 40. Display total, average, and Pass/Fail.

marks1 = float(input("Enter marks in Subject 1: "))
marks2 = float(input("Enter marks in Subject 2: "))
marks3 = float(input("Enter marks in Subject 3: "))

total = marks1 + marks2 + marks3
average = total / 3

if marks1 >= 40 and marks2 >= 40 and marks3 >= 40:
    result = "Pass"
else:
    result = "Fail"

print("Total:", total)
print("Average:", average)
print("Result:", result)
