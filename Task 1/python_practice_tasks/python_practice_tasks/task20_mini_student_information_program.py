name = "Dhanush"
age = 18
college = "Jain University"
marks1 = float(input("Enter marks in Subject 1: "))
marks2 = float(input("Enter marks in Subject 2: "))
marks3 = float(input("Enter marks in Subject 3: "))
attendance = float(input("Enter attendance percentage: "))
total = marks1 + marks2 + marks3
average = total / 3
percentage = (total / 300) * 100
cond1 = percentage >= 40
cond2 = attendance >= 75
cond3 = percentage >= 80 and attendance >= 75
cond4 = percentage >= 90 or attendance >= 90
print("----- Mini Student Information Program -----")
print("Student Name:", name)
print("Age:", age)
print("College:", college)
print("Total Marks:", total)
print("Average:", average)
print("Percentage:", percentage)
print("Attendance:", attendance)
print()
print("Percentage >= 40:", cond1)
print("Attendance >= 75:", cond2)
print("Percentage >= 80 AND Attendance >= 75:", cond3)
print("Percentage >= 90 OR Attendance >= 90:", cond4)
