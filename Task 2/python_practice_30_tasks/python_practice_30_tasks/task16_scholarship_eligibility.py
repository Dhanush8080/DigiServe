# Task 16: Scholarship Eligibility
# Take percentage and attendance. Eligible if Percentage >= 85 AND
# Attendance >= 90.

percentage = float(input("Enter your percentage: "))
attendance = float(input("Enter your attendance percentage: "))

if percentage >= 85 and attendance >= 90:
    print("Eligible for Scholarship")
else:
    print("Not Eligible for Scholarship")
