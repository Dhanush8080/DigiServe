# Task 16: Logical AND
# Take Age and Attendance. Check Age >= 18 AND Attendance >= 75.

age = int(input("Enter your age: "))
attendance = float(input("Enter your attendance percentage: "))

result = age >= 18 and attendance >= 75
print("Age >= 18 AND Attendance >= 75:", result)
