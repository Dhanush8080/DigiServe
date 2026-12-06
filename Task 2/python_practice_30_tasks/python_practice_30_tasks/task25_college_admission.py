# Task 25: College Admission
# Take age, percentage, and entrance score. Eligibility requires
# Age >= 18 AND Percentage >= 60 AND Entrance Score >= 50.

age = int(input("Enter your age: "))
percentage = float(input("Enter your percentage: "))
entrance_score = float(input("Enter your entrance score: "))

if age >= 18 and percentage >= 60 and entrance_score >= 50:
    print("Eligible for Admission")
else:
    print("Not Eligible for Admission")
