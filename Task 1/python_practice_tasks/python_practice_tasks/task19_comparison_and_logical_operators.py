# Task 19: Comparison + Logical Operators
# Take Age, Marks, Attendance. Check two combined conditions.

age = int(input("Enter your age: "))
marks = float(input("Enter your marks: "))
attendance = float(input("Enter your attendance percentage: "))

result1 = age >= 18 and marks >= 40
result2 = marks >= 80 or attendance >= 90

print("Age >= 18 AND Marks >= 40:", result1)
print("Marks >= 80 OR Attendance >= 90:", result2)
